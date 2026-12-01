import unittest
from tempfile import TemporaryDirectory
from unittest.mock import patch

import httpx

from app.config import Settings
from app.main import app
from app.operations_store import initialize_database, save_promotion


class ShowcaseEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def test_production_frontend_origin_is_allowed(self):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            response = await client.options(
                "/healthz",
                headers={
                    "Origin": "https://dripburger.vercel.app",
                    "Access-Control-Request-Method": "GET",
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "https://dripburger.vercel.app",
        )

    async def test_showcase_route_returns_items_with_local_vite_cors(self):
        def responder(request):
            if request.url.path != "/api/menu-items":
                return httpx.Response(404)
            return httpx.Response(200, json={
                "data": [{
                    "id": 13,
                    "documentId": "item-13",
                    "name": "Smash Burger",
                    "description": "House burger",
                    "price": 1250,
                    "is_available": True,
                    "status_badge": "best_seller",
                    "restaurant_id": "restaurant-1",
                    "image": {
                        "url": "/uploads/burger-original.jpg",
                        "formats": {
                            "medium": {"url": "/uploads/burger-medium.jpg"},
                        },
                    },
                }],
                "meta": {"pagination": {"pageCount": 1}},
            })

        temp_dir = TemporaryDirectory()
        self.addCleanup(temp_dir.cleanup)
        settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=("http://localhost:5173", "http://127.0.0.1:5173"),
            request_timeout_seconds=2,
            operations_db_path=f"{temp_dir.name}/operations.sqlite3",
        )
        previous_client = getattr(app.state, "strapi_client", None)
        upstream_client = httpx.AsyncClient(transport=httpx.MockTransport(responder))
        app.state.strapi_client = upstream_client
        try:
            with patch("app.main.settings", settings):
                async with httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app),
                    base_url="http://test",
                ) as client:
                    response = await client.get(
                        "/api/v1/showcase",
                        headers={"Origin": "http://127.0.0.1:5174"},
                    )
        finally:
            await upstream_client.aclose()
            if previous_client is None:
                del app.state.strapi_client
            else:
                app.state.strapi_client = previous_client

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["access-control-allow-origin"], "http://127.0.0.1:5174")
        self.assertEqual(response.json()[0]["documentId"], "item-13")
        self.assertEqual(
            response.json()[0]["image"]["url"],
            "http://strapi.test/uploads/burger-medium.jpg",
        )


class PromotionsEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def test_promotions_route_returns_active_local_promotions(self):
        with TemporaryDirectory() as temp_dir:
            settings = Settings(
                strapi_url="http://strapi.test",
                strapi_api_token=None,
                restaurant_id="restaurant-1",
                cors_origins=(),
                request_timeout_seconds=2,
                operations_db_path=f"{temp_dir}/operations.sqlite3",
            )
            initialize_database(settings)
            save_promotion(
                settings,
                "Weekend Drip Box",
                "Burger and loaded fries",
                "Limited drop",
                "Friday-Sunday",
                True,
                1,
                "manager@example.com",
                "promo-8",
            )
            save_promotion(
                settings,
                "Paused promotion",
                "",
                "",
                "",
                False,
                2,
                "manager@example.com",
                "promo-9",
            )
            with patch("app.main.settings", settings):
                async with httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app),
                    base_url="http://test",
                ) as client:
                    response = await client.get("/api/v1/promotions")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["documentId"], "promo-8")
        self.assertEqual(response.json()[0]["title"], "Weekend Drip Box")
        self.assertIsNone(response.json()[0]["price"])
        self.assertIsNone(response.json()[0]["image"])


if __name__ == "__main__":
    unittest.main()
