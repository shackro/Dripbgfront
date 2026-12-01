import unittest

import httpx

from app.config import Settings
from app.strapi import (
    _map_item,
    _map_item_summary,
    fetch_active_promotions,
    fetch_homepage_showcase,
    fetch_menu_filtered,
    fetch_showcase_items,
)


class StrapiMappingTests(unittest.TestCase):
    def test_maps_flattened_strapi_v5_item_and_relative_media_url(self):
        item = _map_item(
            {
                "id": 13,
                "documentId": "item-13",
                "name": "Smash Burger",
                "description": "House burger",
                "price": "1250.00",
                "is_available": True,
                "status_badge": "best_seller",
                "spice_level": "mild",
                "is_halal": True,
                "is_vegetarian": False,
                "is_vegan": False,
                "restaurant_id": "restaurant-1",
                "category": {
                    "id": 2,
                    "documentId": "category-2",
                    "name": "Burgers",
                    "restaurant_id": "restaurant-1",
                },
                "image": {"url": "/uploads/burger.jpg", "alternativeText": "Burger"},
                "inclusions": [{"label": "Fries"}],
                "suggested_addons": [
                    {"id": 14, "documentId": "addon-14", "name": "Extra Cheese", "price": "100"}
                ],
            },
            "http://127.0.0.1:1337",
        )

        self.assertEqual(item.id, "item-13")
        self.assertEqual(item.documentId, "item-13")
        self.assertEqual(item.image.url, "http://127.0.0.1:1337/uploads/burger.jpg")
        self.assertEqual(item.category.documentId, "category-2")
        self.assertEqual(item.inclusions[0].label, "Fries")
        self.assertEqual(item.suggested_addons[0].name, "Extra Cheese")
        self.assertTrue(item.is_available)

    def test_maps_strapi_v4_attributes_and_defaults_unknown_availability_to_unavailable(self):
        item = _map_item(
            {
                "id": 8,
                "attributes": {
                    "name": "Mystery Dish",
                    "price": 300,
                    "restaurant_id": "restaurant-1",
                },
            },
            "https://cms.example.test",
        )

        self.assertEqual(item.id, "8")
        self.assertEqual(item.name, "Mystery Dish")
        self.assertFalse(item.is_available)
        self.assertEqual(item.status_badge, "none")
        self.assertIsNone(item.image)

    def test_preserves_missing_menu_price_as_unpriced(self):
        item = _map_item(
            {
                "id": 22,
                "documentId": "unpriced-item",
                "name": "Branch priced drink",
                "restaurant_id": "restaurant-1",
                "is_available": True,
            },
            "https://cms.example.test",
        )

        self.assertIsNone(item.price)
        self.assertTrue(item.is_available)

    def test_maps_addon_images_from_strapi_flat_relations(self):
        addon = _map_item_summary(
            {
                "id": 4,
                "documentId": "addon-4",
                "name": "Sauce",
                "price": 50,
                "image": {"url": "https://cdn.example.test/sauce.jpg"},
            },
            "https://cms.example.test",
        )

        self.assertEqual(addon.image.url, "https://cdn.example.test/sauce.jpg")

    def test_prefers_large_strapi_image_format_for_menu_items(self):
        item = _map_item(
            {
                "id": 13,
                "documentId": "item-13",
                "name": "Smash Burger",
                "price": 1250,
                "is_available": True,
                "restaurant_id": "restaurant-1",
                "image": {
                    "url": "/uploads/burger-original.jpg",
                    "formats": {
                        "small": {"url": "/uploads/burger-small.jpg"},
                        "medium": {"url": "/uploads/burger-medium.jpg"},
                        "large": {"url": "/uploads/burger-large.jpg"},
                    },
                },
            },
            "https://cms.example.test",
        )

        self.assertEqual(item.image.url, "https://cms.example.test/uploads/burger-large.jpg")

    def test_maps_up_to_three_gallery_images_and_keeps_the_legacy_image(self):
        item = _map_item(
            {
                "id": 13,
                "documentId": "item-13",
                "name": "Smash Burger",
                "price": 1250,
                "is_available": True,
                "restaurant_id": "restaurant-1",
                "image": {"url": "/uploads/primary.jpg", "alternativeText": "Primary view"},
                "gallery": [
                    {"url": "/uploads/front.jpg", "alternativeText": "Front view"},
                    {"url": "/uploads/side.jpg", "alternativeText": "Side view"},
                    {"url": "/uploads/detail.jpg", "alternativeText": "Detail view"},
                    {"url": "/uploads/extra.jpg", "alternativeText": "Extra view"},
                ],
            },
            "https://cms.example.test",
        )

        self.assertEqual(item.image.url, "https://cms.example.test/uploads/primary.jpg")
        self.assertEqual(
            [image.url for image in item.images],
            [
                "https://cms.example.test/uploads/front.jpg",
                "https://cms.example.test/uploads/side.jpg",
                "https://cms.example.test/uploads/detail.jpg",
            ],
        )
        self.assertEqual([image.label for image in item.images], ["Main View", "View 2", "View 3"])


class StrapiFetchTests(unittest.IsolatedAsyncioTestCase):
    async def test_fetches_active_homepage_slides_with_media_and_controls(self):
        requests = []

        def responder(request):
            requests.append(request)
            return httpx.Response(200, json={
                "data": [
                    {
                        "id": 8,
                        "documentId": "slide-8",
                        "tab_label": "Burgers",
                        "eyebrow": "Made to order",
                        "headline": "The signature stack",
                        "body": "Smashed and sauced.",
                        "media_url": "https://cdn.example.test/burger.jpg",
                        "button_label": "Order now",
                        "button_link": "/menu",
                        "accent": "amber",
                        "layout": "media-right",
                        "autoplay_seconds": 9,
                        "pause_on_hover": False,
                        "is_active": True,
                        "restaurant_id": "restaurant-1",
                    },
                    {
                        "id": 9,
                        "documentId": "slide-9",
                        "tab_label": "Drinks",
                        "headline": "Cold drinks",
                        "media": {"url": "/uploads/shake.mp4"},
                        "is_active": True,
                        "restaurant_id": "restaurant-1",
                    },
                    {
                        "id": 10,
                        "documentId": "slide-10",
                        "tab_label": "No media",
                        "headline": "Hidden slide",
                        "is_active": True,
                        "restaurant_id": "restaurant-1",
                    },
                ],
                "meta": {"pagination": {"pageCount": 1}},
            })

        settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=(),
            request_timeout_seconds=2,
        )
        async with httpx.AsyncClient(transport=httpx.MockTransport(responder)) as client:
            slides = await fetch_homepage_showcase(client, settings)

        self.assertEqual([slide["id"] for slide in slides], ["slide-8", "slide-9"])
        self.assertEqual(slides[0]["media_url"], "https://cdn.example.test/burger.jpg")
        self.assertEqual(slides[0]["autoplay_seconds"], 9)
        self.assertFalse(slides[0]["pause_on_hover"])
        self.assertEqual(slides[1]["media_url"], "http://strapi.test/uploads/shake.mp4")
        self.assertEqual(slides[1]["autoplay_seconds"], 7)
        self.assertTrue(slides[1]["pause_on_hover"])
        params = requests[0].url.params
        self.assertEqual(params["filters[restaurant_id][$eq]"], "restaurant-1")
        self.assertEqual(params["filters[is_active][$eq]"], "true")
        self.assertEqual(params["populate"], "media")

    async def test_fetches_active_promotions_for_restaurant_and_uses_large_image(self):
        requests = []

        def responder(request):
            requests.append(request)
            return httpx.Response(200, json={
                "data": [
                    {
                        "id": 2,
                        "documentId": "promo-2",
                        "title": "Weekend Drip Box",
                        "description": "A burger combo",
                        "price": 1150,
                        "badge_text": "Limited drop",
                        "is_active": True,
                        "sort_order": 2,
                        "restaurant_id": "restaurant-1",
                        "image": {
                            "url": "/uploads/original.jpg",
                            "formats": {
                                "medium": {"url": "/uploads/medium.jpg"},
                                "large": {"url": "/uploads/large.jpg"},
                            },
                        },
                    },
                    {
                        "id": 1,
                        "documentId": "promo-1",
                        "title": "Friday Smash",
                        "price": 950,
                        "is_active": True,
                        "sort_order": 1,
                        "restaurant_id": "restaurant-1",
                    },
                    {
                        "id": 3,
                        "documentId": "promo-3",
                        "title": "Inactive deal",
                        "price": 500,
                        "is_active": False,
                        "sort_order": 0,
                        "restaurant_id": "restaurant-1",
                    },
                ],
                "meta": {"pagination": {"pageCount": 1}},
            })

        settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=(),
            request_timeout_seconds=2,
        )
        async with httpx.AsyncClient(transport=httpx.MockTransport(responder)) as client:
            promotions = await fetch_active_promotions(client, settings)

        self.assertEqual([promo.documentId for promo in promotions], ["promo-1", "promo-2"])
        self.assertEqual(promotions[1].image.url, "http://strapi.test/uploads/large.jpg")
        self.assertEqual(len(requests), 1)
        params = requests[0].url.params
        self.assertEqual(params["filters[restaurant_id][$eq]"], "restaurant-1")
        self.assertEqual(params["filters[is_active][$eq]"], "true")
        self.assertEqual(params["pagination[pageSize]"], "3")
        self.assertEqual(params["sort[0]"], "sort_order:asc")
        self.assertEqual(params["populate[image]"], "true")


    async def test_fetches_both_collections_and_scopes_them_to_restaurant(self):
        requests = []

        def responder(request):
            requests.append(request)
            if request.url.path.endswith("/categories"):
                return httpx.Response(200, json={
                    "data": [{
                        "id": 2,
                        "documentId": "category-2",
                        "name": "Burgers",
                        "icon_emoji": "🍔",
                        "sort_order": 1,
                        "restaurant_id": "restaurant-1",
                    }],
                    "meta": {"pagination": {"pageCount": 1}},
                })
            return httpx.Response(200, json={
                "data": [{
                    "id": 13,
                    "documentId": "item-13",
                    "name": "Smash Burger",
                    "price": 1250,
                    "is_available": True,
                    "restaurant_id": "restaurant-1",
                    "category": {
                        "id": 2,
                        "documentId": "category-2",
                        "name": "Burgers",
                        "restaurant_id": "restaurant-1",
                    },
                }],
                "meta": {"pagination": {"pageCount": 1}},
            })

        settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=(),
            request_timeout_seconds=2,
        )
        async with httpx.AsyncClient(transport=httpx.MockTransport(responder)) as client:
            categories, items = await fetch_menu_filtered(
                client,
                settings,
                available_only=True,
                category_id="category-2",
            )

        self.assertEqual([category.name for category in categories], ["Burgers"])
        self.assertEqual([item.name for item in items], ["Smash Burger"])
        self.assertEqual(len(requests), 2)
        for request in requests:
            self.assertEqual(
                request.url.params["filters[restaurant_id][$eq]"],
                "restaurant-1",
            )
        menu_request = next(request for request in requests if request.url.path.endswith("/menu-items"))
        self.assertEqual(menu_request.url.params["filters[is_available][$eq]"], "true")
        self.assertEqual(menu_request.url.params["filters[category][documentId][$eq]"], "category-2")
        self.assertEqual(menu_request.url.params["populate[gallery]"], "true")

    async def test_showcase_query_scopes_and_filters_featured_available_items(self):
        requests = []

        def responder(request):
            requests.append(request)
            return httpx.Response(200, json={
                "data": [
                    {
                        "id": 13,
                        "documentId": "item-13",
                        "name": "Chef Burger",
                        "price": 1250,
                        "is_available": True,
                        "status_badge": "chefs_choice",
                        "restaurant_id": "restaurant-1",
                        "image": {"url": "/uploads/chef.jpg"},
                    },
                    {
                        "id": 14,
                        "documentId": "item-14",
                        "name": "Best Seller Burger",
                        "price": 1350,
                        "is_available": True,
                        "status_badge": "best_seller",
                        "restaurant_id": "restaurant-1",
                        "image": {"url": "/uploads/best-seller.jpg"},
                    },
                    {
                        "id": 15,
                        "documentId": "item-15",
                        "name": "Unavailable Burger",
                        "price": 1000,
                        "is_available": False,
                        "status_badge": "best_seller",
                        "restaurant_id": "restaurant-1",
                    },
                    {
                        "id": 16,
                        "documentId": "item-16",
                        "name": "Regular Burger",
                        "price": 900,
                        "is_available": True,
                        "restaurant_id": "restaurant-1",
                    },
                ],
                "meta": {"pagination": {"pageCount": 1}},
            })

        settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=(),
            request_timeout_seconds=2,
        )
        async with httpx.AsyncClient(transport=httpx.MockTransport(responder)) as client:
            items = await fetch_showcase_items(client, settings)

        self.assertEqual([item.documentId for item in items], ["item-14", "item-13"])
        self.assertEqual(len(requests), 1)
        params = requests[0].url.params
        self.assertEqual(params["filters[restaurant_id][$eq]"], "restaurant-1")
        self.assertEqual(params["filters[is_available][$eq]"], "true")
        self.assertEqual(params["populate[gallery]"], "true")

    async def test_showcase_falls_back_to_available_items_with_real_gallery_media(self):
        requests = []

        def responder(request):
            requests.append(request)
            return httpx.Response(200, json={
                "data": [
                    {
                        "id": 1,
                        "documentId": "item-1",
                        "name": "Burger",
                        "is_available": True,
                        "restaurant_id": "restaurant-1",
                        "gallery": [
                            {"url": "/uploads/burger-front.jpg"},
                            {"url": "/uploads/burger-side.jpg"},
                        ],
                    },
                    {
                        "id": 2,
                        "documentId": "item-2",
                        "name": "No Photo",
                        "is_available": True,
                        "restaurant_id": "restaurant-1",
                    },
                    {
                        "id": 3,
                        "documentId": "item-3",
                        "name": "Wings",
                        "is_available": True,
                        "restaurant_id": "restaurant-1",
                        "image": {"url": "/uploads/wings.jpg"},
                    },
                    {
                        "id": 4,
                        "documentId": "item-4",
                        "name": "Unavailable",
                        "is_available": False,
                        "restaurant_id": "restaurant-1",
                        "image": {"url": "/uploads/unavailable.jpg"},
                    },
                ],
                "meta": {"pagination": {"pageCount": 1}},
            })

        settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=(),
            request_timeout_seconds=2,
        )
        async with httpx.AsyncClient(transport=httpx.MockTransport(responder)) as client:
            items = await fetch_showcase_items(client, settings)

        self.assertEqual([item.documentId for item in items], ["item-1", "item-3"])
        self.assertEqual(
            [image.url for image in items[0].images],
            [
                "http://strapi.test/uploads/burger-front.jpg",
                "http://strapi.test/uploads/burger-side.jpg",
            ],
        )
        self.assertEqual(requests[0].url.params["populate[gallery]"], "true")


if __name__ == "__main__":
    unittest.main()
