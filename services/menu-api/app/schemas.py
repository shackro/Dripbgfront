from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class CategoryRef(BaseModel):
    id: str
    documentId: str
    name: str
    icon_emoji: str | None = None
    sort_order: int | None = None
    restaurant_id: str


class Category(CategoryRef):
    pass


class ChecklistItem(BaseModel):
    label: str


class MenuImage(BaseModel):
    url: str
    label: str = "Main View"
    alternative_text: str | None = None


class MenuItem(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    documentId: str
    name: str
    description: str = ""
    price: float | None = None
    is_available: bool
    station: Literal["grill", "cold_bar"] | None = None
    color_hex: str | None = None
    status_badge: Literal["best_seller", "chefs_choice", "none"] = "none"
    spice_level: Literal["mild", "medium", "hot"] | None = None
    is_halal: bool = False
    is_vegetarian: bool = False
    is_vegan: bool = False
    restaurant_id: str
    category: CategoryRef | None = None
    image: MenuImage | None = None
    images: list[MenuImage] = Field(default_factory=list)
    inclusions: list[ChecklistItem] = Field(default_factory=list)
    suggested_addons: list[MenuItemSummary] = Field(default_factory=list)


class MenuItemSummary(BaseModel):
    id: str
    documentId: str
    name: str
    price: float | None = None
    image: MenuImage | None = None


class Promotion(BaseModel):
    id: str
    documentId: str
    title: str
    description: str = ""
    price: float | None = None
    badge_text: str | None = None
    image: MenuImage | None = None
    is_active: bool
    sort_order: int = 0
    restaurant_id: str


class MenuResponse(BaseModel):
    categories: list[Category]
    items: list[MenuItem]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
