from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)


class OrderItemInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    dishId: str = Field(min_length=1, max_length=128)
    quantity: int = Field(ge=1, le=50)
    spiceLevel: str | None = Field(default=None, max_length=30)
    specialInstructions: str = Field(default="", max_length=500)
    addons: list[dict[str, object]] = Field(default_factory=list, max_length=20)


class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customerName: str = Field(min_length=1, max_length=100)
    customerPhone: str = Field(min_length=7, max_length=30)
    fulfillment: Literal["dine-in", "takeaway", "delivery"]
    tableId: str = Field(default="", max_length=40)
    deliveryAddress: str = Field(default="", max_length=500)
    channel: Literal["walk-in", "call-center"] = "walk-in"
    items: list[OrderItemInput] = Field(min_length=1, max_length=30)


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "preparing", "ready", "served"]


class PaymentRecordInput(BaseModel):
    method: Literal["cash", "manual_mpesa"]
    receiptReference: str = Field(default="", max_length=80)


class InventoryUpdate(BaseModel):
    isAvailable: bool


class PromotionInput(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=500)
    badgeText: str = Field(default="", max_length=60)
    schedule: str = Field(default="", max_length=120)
    isActive: bool = True
    sortOrder: int = Field(default=0, ge=0, le=10000)


class StaffCreate(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    displayName: str = Field(min_length=1, max_length=100)
    role: Literal["manager", "cashier", "kitchen"]
    password: str = Field(min_length=12, max_length=256)


class StaffActiveUpdate(BaseModel):
    active: bool


class OperationsHealth(BaseModel):
    status: Literal["ok"] = "ok"
