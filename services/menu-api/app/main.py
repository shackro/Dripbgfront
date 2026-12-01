from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from app.config import get_settings
from app.operations_api import router as operations_router
from app.operations_store import get_menu_overrides, initialize_database, public_promotions
from app.schemas import HealthResponse, MenuItem, MenuResponse, Promotion
from app.strapi import (
    StrapiError,
    fetch_homepage_showcase,
    fetch_menu_filtered,
    fetch_showcase_items,
)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database(settings)
    app.state.settings = settings
    headers = {}
    if settings.strapi_api_token:
        headers["Authorization"] = f"Bearer {settings.strapi_api_token}"
    async with httpx.AsyncClient(
        timeout=settings.request_timeout_seconds,
        headers=headers,
    ) as client:
        app.state.strapi_client = client
        yield


app = FastAPI(title="Restaurant Menu API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys((
        *settings.cors_origins,
        "https://dripburger.vercel.app",
    ))),
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1):517\d{1,3}$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Accept", "Authorization", "Content-Type", "Idempotency-Key"],
)
app.include_router(operations_router)


@app.get("/healthz", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse()


def _strapi_http_exception(error: StrapiError) -> HTTPException:
    if error.status_code in (401, 403):
        detail = "Strapi denied access. Enable read-only menu access or configure STRAPI_API_TOKEN."
    elif error.status_code == 404:
        detail = "The configured Strapi content endpoint was not found."
    elif error.status_code is None:
        detail = "Strapi could not be reached or returned invalid content data."
    else:
        detail = "Strapi returned an error while loading content."
    return HTTPException(status_code=502, detail=detail)


@app.get("/api/v1/menu", response_model=MenuResponse)
async def get_menu(
    request: Request,
    available_only: bool = False,
    category_id: str | None = Query(default=None, max_length=128),
) -> MenuResponse:
    if not settings.restaurant_id:
        raise HTTPException(status_code=503, detail="MENU_RESTAURANT_ID is not configured.")

    try:
        categories, items = await fetch_menu_filtered(
            request.app.state.strapi_client,
            settings,
            available_only=available_only,
            category_id=category_id,
        )
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except StrapiError as error:
        raise _strapi_http_exception(error) from error
    except (TypeError, ValueError, ValidationError) as error:
        raise HTTPException(status_code=502, detail="Strapi menu data did not match the expected schema.") from error

    overrides = get_menu_overrides(settings)
    items = [
        item.model_copy(update={"is_available": overrides[item.documentId]})
        if item.documentId in overrides else item
        for item in items
    ]
    return MenuResponse(categories=categories, items=items)


@app.get("/api/v1/promotions", response_model=list[Promotion])
async def get_promotions(request: Request) -> list[Promotion]:
    if not settings.restaurant_id:
        raise HTTPException(status_code=503, detail="MENU_RESTAURANT_ID is not configured.")

    return [Promotion.model_validate(promo) for promo in public_promotions(settings)]


@app.get("/api/v1/homepage-showcase")
async def get_homepage_showcase(request: Request) -> list[dict]:
    try:
        return await fetch_homepage_showcase(request.app.state.strapi_client, settings)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except StrapiError as error:
        raise _strapi_http_exception(error) from error


@app.get("/api/v1/showcase", response_model=list[MenuItem])
async def get_showcase(request: Request) -> list[MenuItem]:
    if not settings.restaurant_id:
        raise HTTPException(status_code=503, detail="MENU_RESTAURANT_ID is not configured.")

    try:
        items = await fetch_showcase_items(request.app.state.strapi_client, settings)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except StrapiError as error:
        raise _strapi_http_exception(error) from error
    except (TypeError, ValueError, ValidationError) as error:
        raise HTTPException(status_code=502, detail="Strapi menu data did not match the expected schema.") from error

    overrides = get_menu_overrides(settings)
    return [
        item.model_copy(update={"is_available": overrides[item.documentId]})
        if item.documentId in overrides else item
        for item in items
        if overrides.get(item.documentId, item.is_available)
    ]
