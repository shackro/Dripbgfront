from __future__ import annotations

import sqlite3
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status

from app.config import Settings
from app.operations_auth import get_current_staff, issue_token, require_roles
from app.operations_schemas import (
    InventoryUpdate,
    LoginRequest,
    OperationsHealth,
    OrderCreate,
    OrderStatusUpdate,
    PaymentRecordInput,
    PromotionInput,
    StaffActiveUpdate,
    StaffCreate,
)
from app.operations_store import (
    authenticate_staff,
    create_order,
    create_staff,
    get_menu_overrides,
    get_order,
    initialize_database,
    list_orders,
    list_payment_ledger,
    list_promotions,
    list_staff,
    public_promotions,
    record_payment,
    save_promotion,
    set_menu_availability,
    set_order_status,
    set_staff_active,
)
from app.schemas import MenuItem
from app.strapi import StrapiError, fetch_menu_filtered

router = APIRouter(prefix="/api/v1")


def _settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    initialize_database(settings)
    return settings


def _strapi_client(request: Request):
    return request.app.state.strapi_client


async def _load_menu(request: Request) -> tuple[list[Any], list[MenuItem]]:
    settings = _settings(request)
    if not settings.restaurant_id:
        raise HTTPException(status_code=503, detail="MENU_RESTAURANT_ID is not configured.")
    try:
        categories, items = await fetch_menu_filtered(
            _strapi_client(request), settings, available_only=False, category_id=None
        )
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except StrapiError as error:
        raise HTTPException(status_code=502, detail="Could not load the current CMS menu.") from error
    overrides = get_menu_overrides(settings)
    return categories, [
        item.model_copy(update={"is_available": overrides[item.documentId]})
        if item.documentId in overrides else item
        for item in items
    ]


def _price_order(payload: OrderCreate, menu_items: list[MenuItem]) -> tuple[list[dict[str, Any]], float]:
    menu_by_id = {item.documentId: item for item in menu_items}
    priced_items = []
    total = 0.0
    for requested in payload.items:
        item = menu_by_id.get(requested.dishId)
        if not item:
            raise HTTPException(status_code=404, detail="A selected menu item no longer exists.")
        if not item.is_available:
            raise HTTPException(status_code=409, detail=f"{item.name} is currently unavailable.")
        if item.price is None:
            raise HTTPException(status_code=409, detail=f"The price for {item.name} has not been set by the branch.")
        allowed_addons = {addon.documentId: addon for addon in item.suggested_addons}
        priced_addons = []
        for addon_request in requested.addons:
            addon_id = addon_request.get("dishId")
            addon_quantity = addon_request.get("quantity", 1)
            if not isinstance(addon_id, str) or not isinstance(addon_quantity, int) or not 1 <= addon_quantity <= 20:
                raise HTTPException(status_code=422, detail="An order add-on is invalid.")
            addon = allowed_addons.get(addon_id)
            if not addon:
                raise HTTPException(status_code=422, detail=f"An add-on is not available for {item.name}.")
            if addon.price is None:
                raise HTTPException(status_code=409, detail=f"The price for {addon.name} has not been set by the branch.")
            priced_addons.append({
                "dishId": addon.documentId,
                "name": addon.name,
                "price": addon.price,
                "quantity": addon_quantity,
            })
        line_total = requested.quantity * (
            item.price + sum(addon["price"] * addon["quantity"] for addon in priced_addons)
        )
        total += line_total
        priced_items.append({
            "dishId": item.documentId,
            "name": item.name,
            "qty": requested.quantity,
            "price": item.price,
            "spiceLevel": requested.spiceLevel,
            "specialInstructions": requested.specialInstructions.strip(),
            "addons": priced_addons,
        })
    return priced_items, round(total, 2)


async def _create_order(
    request: Request,
    payload: OrderCreate,
    channel: str,
    actor: dict[str, Any] | None,
    idempotency_key: str | None,
) -> dict[str, Any]:
    settings = _settings(request)
    _, menu_items = await _load_menu(request)
    priced_items, total = _price_order(payload, menu_items)
    return create_order(
        settings,
        payload.model_dump(),
        priced_items,
        total,
        channel,
        actor["email"] if actor else None,
        idempotency_key,
    )


@router.get("/ops/health", response_model=OperationsHealth)
async def operations_health(request: Request) -> OperationsHealth:
    _settings(request)
    return OperationsHealth()


@router.post("/auth/login")
async def login(payload: LoginRequest, request: Request) -> dict[str, Any]:
    settings = _settings(request)
    if not settings.operations_jwt_secret:
        raise HTTPException(status_code=503, detail="Staff authentication is not configured.")
    user = authenticate_staff(settings, payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    return {"accessToken": issue_token(user, settings.operations_jwt_secret), "tokenType": "bearer", "user": user}


@router.get("/auth/me")
async def current_user(
    request: Request,
    user: dict[str, Any] = Depends(get_current_staff),
) -> dict[str, Any]:
    _settings(request)
    return user


@router.post("/orders", status_code=status.HTTP_201_CREATED)
async def submit_customer_order(
    payload: OrderCreate,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key", max_length=128),
) -> dict[str, Any]:
    if payload.fulfillment == "dine-in" and not payload.tableId.strip():
        raise HTTPException(status_code=422, detail="A table number is required for dine-in orders.")
    if payload.fulfillment == "delivery" and not payload.deliveryAddress.strip():
        raise HTTPException(status_code=422, detail="A delivery address is required.")
    return await _create_order(request, payload, "website", None, idempotency_key)


@router.get("/ops/orders")
async def get_orders(
    request: Request,
    status_filter: str | None = None,
    user: dict[str, Any] = Depends(require_roles("manager", "cashier", "kitchen")),
) -> list[dict[str, Any]]:
    _settings(request)
    if status_filter and status_filter not in {"pending", "preparing", "ready", "served"}:
        raise HTTPException(status_code=422, detail="Invalid order status filter.")
    return list_orders(request.app.state.settings, status_filter)


@router.post("/ops/orders", status_code=status.HTTP_201_CREATED)
async def create_staff_order(
    payload: OrderCreate,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager", "cashier")),
) -> dict[str, Any]:
    if payload.fulfillment == "dine-in" and not payload.tableId.strip():
        raise HTTPException(status_code=422, detail="A table number is required for dine-in orders.")
    if payload.fulfillment == "delivery" and not payload.deliveryAddress.strip():
        raise HTTPException(status_code=422, detail="A delivery address is required.")
    return await _create_order(request, payload, payload.channel, user, None)


@router.patch("/ops/orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    payload: OrderStatusUpdate,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager", "cashier", "kitchen")),
) -> dict[str, Any]:
    try:
        order = set_order_status(request.app.state.settings, order_id, payload.status, user["email"])
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return order


@router.post("/ops/orders/{order_id}/payment")
async def confirm_manual_payment(
    order_id: str,
    payload: PaymentRecordInput,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager", "cashier")),
) -> dict[str, Any]:
    try:
        order = record_payment(
            request.app.state.settings,
            order_id,
            payload.method,
            payload.receiptReference,
            user["email"],
        )
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return order


@router.get("/ops/payments")
async def get_payment_ledger(
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager", "cashier")),
) -> list[dict[str, Any]]:
    _settings(request)
    return list_payment_ledger(request.app.state.settings)


@router.get("/ops/inventory")
async def get_inventory(
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> list[dict[str, Any]]:
    _, menu_items = await _load_menu(request)
    return [
        {
            "id": item.documentId,
            "name": item.name,
            "category": item.category.name if item.category else "Menu",
            "price": item.price,
            "isAvailable": item.is_available,
        }
        for item in menu_items
    ]


@router.patch("/ops/inventory/{document_id}")
async def update_inventory(
    document_id: str,
    payload: InventoryUpdate,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> dict[str, Any]:
    _, menu_items = await _load_menu(request)
    item = next((entry for entry in menu_items if entry.documentId == document_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found.")
    set_menu_availability(request.app.state.settings, document_id, payload.isAvailable, user["email"])
    return {"id": document_id, "name": item.name, "isAvailable": payload.isAvailable}


@router.get("/ops/promotions")
async def get_admin_promotions(
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> list[dict[str, Any]]:
    _settings(request)
    return list_promotions(request.app.state.settings)


@router.post("/ops/promotions", status_code=status.HTTP_201_CREATED)
async def create_promotion(
    payload: PromotionInput,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> dict[str, Any]:
    _settings(request)
    return save_promotion(
        request.app.state.settings,
        payload.title,
        payload.description,
        payload.badgeText,
        payload.schedule,
        payload.isActive,
        payload.sortOrder,
        user["email"],
    )


@router.patch("/ops/promotions/{promotion_id}")
async def update_promotion(
    promotion_id: str,
    payload: PromotionInput,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> dict[str, Any]:
    _settings(request)
    if not any(item["id"] == promotion_id for item in list_promotions(request.app.state.settings)):
        raise HTTPException(status_code=404, detail="Promotion not found.")
    return save_promotion(
        request.app.state.settings,
        payload.title,
        payload.description,
        payload.badgeText,
        payload.schedule,
        payload.isActive,
        payload.sortOrder,
        user["email"],
        promotion_id,
    )


@router.get("/ops/staff")
async def get_staff(
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> list[dict[str, Any]]:
    _settings(request)
    return list_staff(request.app.state.settings)


@router.post("/ops/staff", status_code=status.HTTP_201_CREATED)
async def add_staff(
    payload: StaffCreate,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> dict[str, Any]:
    _settings(request)
    try:
        return create_staff(
            request.app.state.settings,
            payload.email,
            payload.displayName,
            payload.role,
            payload.password,
            user["email"],
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except sqlite3.IntegrityError as error:
        raise HTTPException(status_code=409, detail="A staff account with that email already exists.") from error


@router.patch("/ops/staff/{staff_id}/active")
async def set_staff_status(
    staff_id: str,
    payload: StaffActiveUpdate,
    request: Request,
    user: dict[str, Any] = Depends(require_roles("manager")),
) -> dict[str, Any]:
    _settings(request)
    if staff_id == user["id"] and not payload.active:
        raise HTTPException(status_code=409, detail="You cannot disable your own manager account.")
    result = set_staff_active(request.app.state.settings, staff_id, payload.active, user["email"])
    if not result:
        raise HTTPException(status_code=404, detail="Staff account not found.")
    return result
