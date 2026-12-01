import asyncio
import re
from typing import Any
from urllib.parse import urljoin

import httpx

from app.config import Settings
from app.schemas import (
    Category,
    CategoryRef,
    ChecklistItem,
    MenuImage,
    MenuItem,
    MenuItemSummary,
    Promotion,
)

PAGE_SIZE = 100


class StrapiError(Exception):
    def __init__(self, status_code: int | None = None) -> None:
        self.status_code = status_code


def _attributes(entity: Any) -> dict[str, Any]:
    if not isinstance(entity, dict):
        return {}
    attributes = entity.get("attributes")
    if isinstance(attributes, dict):
        return {**attributes, "id": entity.get("id"), "documentId": entity.get("documentId")}
    return entity


def _relation_entries(value: Any) -> list[dict[str, Any]]:
    if isinstance(value, dict) and "data" in value:
        value = value["data"]
    if value is None:
        return []
    if not isinstance(value, list):
        value = [value]
    return [entry for entry in value if isinstance(entry, dict)]


def _identity(entity: dict[str, Any]) -> tuple[str, str]:
    entity_id = entity.get("id")
    document_id = entity.get("documentId")
    if entity_id is None and document_id is None:
        raise ValueError("Strapi entity has no id.")
    stable_id = str(document_id or entity_id)
    return stable_id, str(document_id or entity_id)


def _media_entry(value: Any) -> dict[str, Any] | None:
    if isinstance(value, dict) and "data" in value:
        value = value["data"]
    if isinstance(value, list):
        value = value[0] if value else None
    if isinstance(value, dict) and "attributes" in value:
        value = _attributes(value)
    return value if isinstance(value, dict) else None


def _media_url(value: Any, base_url: str, size: str = "medium") -> str | None:
    media = _media_entry(value)
    if media is None:
        return None

    formats = media.get("formats")
    candidates = []
    if isinstance(formats, dict):
        candidates.extend(formats.get(name) for name in (size, "medium", "small"))
    candidates.append(media)
    for candidate in candidates:
        if not isinstance(candidate, dict):
            continue
        raw_url = candidate.get("url")
        if isinstance(raw_url, str) and raw_url.strip():
            return urljoin(f"{base_url}/", raw_url)
    return None


def _map_category(entity: dict[str, Any]) -> Category:
    values = _attributes(entity)
    stable_id, document_id = _identity(values)
    return Category(
        id=stable_id,
        documentId=document_id,
        name=str(values.get("name") or ""),
        icon_emoji=values.get("icon_emoji"),
        sort_order=values.get("sort_order"),
        restaurant_id=str(values.get("restaurant_id") or ""),
    )


def _map_category_ref(value: Any) -> CategoryRef | None:
    entries = _relation_entries(value)
    if not entries:
        return None
    category_values = _attributes(entries[0])
    stable_id, document_id = _identity(category_values)
    return CategoryRef(
        id=stable_id,
        documentId=document_id,
        name=str(category_values.get("name") or ""),
        icon_emoji=category_values.get("icon_emoji"),
        sort_order=category_values.get("sort_order"),
        restaurant_id=str(category_values.get("restaurant_id") or ""),
    )


def _map_image(
    value: Any,
    base_url: str,
    label: str = "Main View",
    size: str = "medium",
) -> MenuImage | None:
    image_url = _media_url(value, base_url, size)
    if image_url is None:
        return None
    image_values = _media_entry(value) or {}
    return MenuImage(
        url=image_url,
        label=label,
        alternative_text=image_values.get("alternativeText"),
    )


def _map_images(value: Any, base_url: str, size: str = "large") -> list[MenuImage]:
    images = []
    for index, entry in enumerate(_relation_entries(value)):
        image = _map_image(
            entry,
            base_url,
            label="Main View" if index == 0 else f"View {index + 1}",
            size=size,
        )
        if image is not None:
            images.append(image)
    return images[:3]


def _map_item_summary(entity: dict[str, Any], base_url: str) -> MenuItemSummary:
    values = _attributes(entity)
    stable_id, document_id = _identity(values)
    return MenuItemSummary(
        id=stable_id,
        documentId=document_id,
        name=str(values.get("name") or ""),
        price=float(values["price"]) if values.get("price") is not None else None,
        image=_map_image(values.get("image"), base_url),
    )


def _map_promotion(entity: dict[str, Any], base_url: str) -> Promotion:
    values = _attributes(entity)
    stable_id, document_id = _identity(values)
    return Promotion(
        id=stable_id,
        documentId=document_id,
        title=str(values.get("title") or ""),
        description=str(values.get("description") or ""),
        price=float(values["price"]) if values.get("price") is not None else None,
        badge_text=values.get("badge_text"),
        image=_map_image(values.get("image"), base_url, size="large"),
        is_active=values.get("is_active") is True,
        sort_order=int(values.get("sort_order") or 0),
        restaurant_id=str(values.get("restaurant_id") or ""),
    )


def _map_item(entity: dict[str, Any], base_url: str) -> MenuItem:
    values = _attributes(entity)
    stable_id, document_id = _identity(values)
    image = _map_image(values.get("image"), base_url, size="large")
    gallery = _map_images(values.get("gallery"), base_url)
    images = gallery or ([image] if image else [])
    image = image or (images[0] if images else None)
    station = values.get("station")
    if station not in {"grill", "cold_bar"}:
        station = None
    color_hex = values.get("color_hex")
    if not isinstance(color_hex, str) or not re.fullmatch(r"#[0-9A-Fa-f]{6}", color_hex):
        color_hex = None
    inclusions = [
        ChecklistItem(label=str(_attributes(entry).get("label") or ""))
        for entry in _relation_entries(values.get("inclusions"))
        if _attributes(entry).get("label")
    ]
    addons = [
        _map_item_summary(entry, base_url)
        for entry in _relation_entries(values.get("suggested_addons"))
    ]
    return MenuItem(
        id=stable_id,
        documentId=document_id,
        name=str(values.get("name") or ""),
        description=str(values.get("description") or ""),
        price=float(values["price"]) if values.get("price") is not None else None,
        # Do not mark an item as orderable unless CMS explicitly says it is available.
        is_available=values.get("is_available") is True,
        station=station,
        color_hex=color_hex,
        status_badge=values.get("status_badge") or "none",
        spice_level=values.get("spice_level"),
        is_halal=values.get("is_halal") is True,
        is_vegetarian=values.get("is_vegetarian") is True,
        is_vegan=values.get("is_vegan") is True,
        restaurant_id=str(values.get("restaurant_id") or ""),
        category=_map_category_ref(values.get("category")),
        image=image,
        images=images,
        inclusions=inclusions,
        suggested_addons=addons,
    )


async def _fetch_collection(
    client: httpx.AsyncClient,
    settings: Settings,
    collection: str,
    extra_params: dict[str, str],
    *,
    page_size: int = PAGE_SIZE,
    max_items: int | None = None,
) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    page = 1
    while True:
        params = {
            "filters[restaurant_id][$eq]": settings.restaurant_id or "",
            "pagination[page]": str(page),
            "pagination[pageSize]": str(page_size),
            **extra_params,
        }
        try:
            response = await client.get(f"{settings.strapi_url}/api/{collection}", params=params)
            response.raise_for_status()
            payload = response.json()
        except httpx.HTTPStatusError as error:
            raise StrapiError(error.response.status_code) from error
        except (httpx.RequestError, ValueError) as error:
            raise StrapiError() from error

        if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
            raise StrapiError()
        page_records = [entry for entry in payload["data"] if isinstance(entry, dict)]
        records.extend(page_records)
        if max_items is not None and len(records) >= max_items:
            return records[:max_items]
        pagination = payload.get("meta", {}).get("pagination", {})
        page_count = pagination.get("pageCount") if isinstance(pagination, dict) else None
        if isinstance(page_count, int):
            if page >= page_count:
                break
        elif len(page_records) < page_size:
            break
        page += 1
    return records


async def fetch_active_promotions(
    client: httpx.AsyncClient,
    settings: Settings,
) -> list[Promotion]:
    if not settings.restaurant_id:
        raise RuntimeError("MENU_RESTAURANT_ID is not configured.")

    records = await _fetch_collection(
        client,
        settings,
        "promotions",
        {
            "filters[is_active][$eq]": "true",
            "populate[image]": "true",
            "sort[0]": "sort_order:asc",
        },
        page_size=3,
        max_items=3,
    )
    promotions = [
        _map_promotion(record, settings.strapi_url)
        for record in records
        if _attributes(record).get("is_active") is True
    ]
    return sorted(promotions, key=lambda promotion: promotion.sort_order)


async def fetch_homepage_showcase(
    client: httpx.AsyncClient,
    settings: Settings,
) -> list[dict[str, Any]]:
    if not settings.restaurant_id:
        raise RuntimeError("MENU_RESTAURANT_ID is not configured.")

    records = await _fetch_collection(
        client,
        settings,
        "showcase-slides",
        {
            "filters[is_active][$eq]": "true",
            "populate": "media",
            "sort[0]": "sort_order:asc",
            "sort[1]": "createdAt:asc",
        },
    )
    slides = []
    for record in records:
        values = _attributes(record)
        media_url = str(values.get("mediaUrl") or values.get("media_url") or "").strip()
        if not media_url:
            media_url = _media_url(values.get("media"), settings.strapi_url, size="large")
        if not media_url:
            continue
        scroll_target_id = str(
            values.get("scrollTargetId") or values.get("scroll_target_id") or ""
        ).strip()
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,63}", scroll_target_id):
            scroll_target_id = ""
        accent_color = str(values.get("accentColor") or values.get("accent") or "amber")
        if accent_color not in {"amber", "pink", "lime", "sky"}:
            accent_color = "amber"
        visual_type = str(values.get("visualType") or "")
        if visual_type not in {"image", "video"}:
            visual_type = ""
        height_preset = str(values.get("heightPreset") or "standard")
        if height_preset not in {"compact", "standard", "tall"}:
            height_preset = "standard"
        slides.append({
            "id": str(values.get("documentId") or values.get("id") or ""),
            "tab_label": str(values.get("tabLabel") or values.get("tab_label") or ""),
            "eyebrow": str(values.get("badge") or values.get("eyebrow") or ""),
            "headline": str(values.get("headline") or ""),
            "highlight_word": str(values.get("highlightWord") or ""),
            "body": str(values.get("description") or values.get("body") or ""),
            "price_or_tag": str(values.get("priceOrTag") or ""),
            "media_url": media_url,
            "button_label": str(values.get("ctaLabel") or values.get("button_label") or ""),
            "button_link": str(values.get("button_link") or "/menu"),
            "scroll_target_id": scroll_target_id,
            "visual_type": visual_type,
            "accent": accent_color,
            "height_preset": height_preset,
            "layout": str(values.get("layout") or "media-left"),
            "autoplay_seconds": int(values.get("autoplay_seconds") or 7),
            "pause_on_hover": values.get("pause_on_hover") is not False,
        })
    return slides


async def fetch_menu(client: httpx.AsyncClient, settings: Settings) -> tuple[list[Category], list[MenuItem]]:
    return await fetch_menu_filtered(client, settings, available_only=False, category_id=None)


async def fetch_menu_filtered(
    client: httpx.AsyncClient,
    settings: Settings,
    available_only: bool,
    category_id: str | None,
) -> tuple[list[Category], list[MenuItem]]:
    if not settings.restaurant_id:
        raise RuntimeError("MENU_RESTAURANT_ID is not configured.")

    categories_raw, items_raw = await _fetch_both_collections(
        client,
        settings,
        available_only=available_only,
        category_id=category_id,
    )
    categories = [_map_category(category) for category in categories_raw]
    items = [_map_item(item, settings.strapi_url) for item in items_raw]
    categories.sort(key=lambda category: (category.sort_order is None, category.sort_order or 0, category.name.casefold()))
    items.sort(key=lambda item: (
        item.category.sort_order is None if item.category else True,
        item.category.sort_order or 0 if item.category else 0,
        item.name.casefold(),
    ))
    return categories, items


async def fetch_showcase_items(
    client: httpx.AsyncClient,
    settings: Settings,
) -> list[MenuItem]:
    if not settings.restaurant_id:
        raise RuntimeError("MENU_RESTAURANT_ID is not configured.")

    item_params = {
        "filters[is_available][$eq]": "true",
        "populate[category]": "true",
        "populate[image]": "true",
        "populate[gallery]": "true",
        "populate[inclusions]": "true",
        "populate[suggested_addons][populate][image]": "true",
        "sort[0]": "name:asc",
    }
    records = await _fetch_collection(client, settings, "menu-items", item_params)
    items = [
        _map_item(record, settings.strapi_url)
        for record in records
    ]
    featured = [
        item
        for item in items
        if item.is_available
        and item.images
        and item.status_badge in ("best_seller", "chefs_choice")
    ]
    featured.sort(key=lambda item: (
        item.status_badge != "best_seller",
        item.name.casefold(),
    ))
    return featured[:3] if featured else [
        item for item in items if item.is_available and item.images
    ][:3]


async def _fetch_both_collections(
    client: httpx.AsyncClient,
    settings: Settings,
    available_only: bool,
    category_id: str | None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    category_params = {"sort[0]": "sort_order:asc"}
    item_params = {
        "populate[category]": "true",
        "populate[image]": "true",
        "populate[gallery]": "true",
        "populate[inclusions]": "true",
        "populate[suggested_addons][populate][image]": "true",
        "sort[0]": "name:asc",
    }
    if available_only:
        item_params["filters[is_available][$eq]"] = "true"
    if category_id:
        item_params["filters[category][documentId][$eq]"] = category_id
    categories, items = await asyncio.gather(
        _fetch_collection(client, settings, "categories", category_params),
        _fetch_collection(client, settings, "menu-items", item_params),
    )
    return categories, items
