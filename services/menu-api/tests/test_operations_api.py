from tempfile import TemporaryDirectory
import unittest
from unittest.mock import AsyncMock, patch

import httpx

from app.config import Settings
from app.main import app
from app.operations_store import create_staff, set_staff_active
from app.schemas import MenuItem


class OperationsApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp_dir = TemporaryDirectory()
        self.settings = Settings(
            strapi_url="http://strapi.test",
            strapi_api_token=None,
            restaurant_id="restaurant-1",
            cors_origins=(),
            request_timeout_seconds=2,
            operations_db_path=f"{self.temp_dir.name}/operations.sqlite3",
            operations_jwt_secret="test-operations-secret-with-at-least-32-chars",
            staff_admin_email="manager@example.com",
            staff_admin_password="manager-password-123",
        )
        self.previous_settings = getattr(app.state, "settings", None)
        self.previous_client = getattr(app.state, "strapi_client", None)
        app.state.settings = self.settings
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://test",
        )

    async def asyncTearDown(self):
        await self.client.aclose()
        if self.previous_settings is None:
            del app.state.settings
        else:
            app.state.settings = self.previous_settings
        if self.previous_client is None:
            if hasattr(app.state, "strapi_client"):
                del app.state.strapi_client
        else:
            app.state.strapi_client = self.previous_client
        self.temp_dir.cleanup()

    async def test_staff_routes_require_auth_and_revoke_deactivated_accounts(self):
        response = await self.client.get("/api/v1/ops/orders")
        self.assertEqual(response.status_code, 401)

        login = await self.client.post(
            "/api/v1/auth/login",
            json={"email": "manager@example.com", "password": "manager-password-123"},
        )
        self.assertEqual(login.status_code, 200)
        token = login.json()["accessToken"]
        manager_headers = {"Authorization": f"Bearer {token}"}

        staff_response = await self.client.get("/api/v1/ops/staff", headers=manager_headers)
        self.assertEqual(staff_response.status_code, 200)
        self.assertEqual(staff_response.json()[0]["role"], "manager")

        kitchen = create_staff(
            self.settings,
            "kitchen@example.com",
            "Kitchen",
            "kitchen",
            "kitchen-password-123",
            "manager@example.com",
        )
        kitchen_login = await self.client.post(
            "/api/v1/auth/login",
            json={"email": kitchen["email"], "password": "kitchen-password-123"},
        )
        kitchen_headers = {"Authorization": f"Bearer {kitchen_login.json()['accessToken']}"}
        forbidden = await self.client.get("/api/v1/ops/staff", headers=kitchen_headers)
        self.assertEqual(forbidden.status_code, 403)

        set_staff_active(self.settings, kitchen["id"], False, "manager@example.com")
        revoked = await self.client.get("/api/v1/auth/me", headers=kitchen_headers)
        self.assertEqual(revoked.status_code, 401)

    async def test_guest_order_uses_server_menu_prices_and_idempotency(self):
        burger = MenuItem(
            id="burger-1",
            documentId="burger-1",
            name="Drip Smash",
            price=1250,
            is_available=True,
            restaurant_id="restaurant-1",
        )
        payload = {
            "customerName": "Test Customer",
            "customerPhone": "+254700000000",
            "fulfillment": "takeaway",
            "items": [{"dishId": "burger-1", "quantity": 2}],
        }
        with patch(
            "app.operations_api._load_menu",
            new=AsyncMock(return_value=([], [burger])),
        ):
            first = await self.client.post(
                "/api/v1/orders",
                json=payload,
                headers={"Idempotency-Key": "order-test-123"},
            )
            retry = await self.client.post(
                "/api/v1/orders",
                json=payload,
                headers={"Idempotency-Key": "order-test-123"},
            )

        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.json()["total"], 2500)
        self.assertEqual(first.json()["items"][0]["price"], 1250)
        self.assertEqual(retry.status_code, 201)
        self.assertEqual(retry.json()["id"], first.json()["id"])

        manager_login = await self.client.post(
            "/api/v1/auth/login",
            json={"email": "manager@example.com", "password": "manager-password-123"},
        )
        headers = {"Authorization": f"Bearer {manager_login.json()['accessToken']}"}
        for status in ("preparing", "ready", "served"):
            updated = await self.client.patch(
                f"/api/v1/ops/orders/{first.json()['id']}/status",
                json={"status": status},
                headers=headers,
            )
            self.assertEqual(updated.status_code, 200)

        payment = await self.client.post(
            f"/api/v1/ops/orders/{first.json()['id']}/payment",
            json={"method": "manual_mpesa", "receiptReference": "ABC123"},
            headers=headers,
        )
        self.assertEqual(payment.status_code, 200)
        self.assertEqual(payment.json()["paymentStatus"], "paid")
        ledger = await self.client.get("/api/v1/ops/payments", headers=headers)
        self.assertEqual(ledger.status_code, 200)
        self.assertEqual(ledger.json()[0]["receiptReference"], "ABC123")

    async def test_guest_order_rejects_an_item_without_a_confirmed_price(self):
        unpriced = MenuItem(
            id="unpriced-1",
            documentId="unpriced-1",
            name="Branch priced drink",
            price=None,
            is_available=True,
            restaurant_id="restaurant-1",
        )
        with patch(
            "app.operations_api._load_menu",
            new=AsyncMock(return_value=([], [unpriced])),
        ):
            response = await self.client.post(
                "/api/v1/orders",
                json={
                    "customerName": "Test Customer",
                    "customerPhone": "+254700000000",
                    "fulfillment": "takeaway",
                    "items": [{"dishId": "unpriced-1", "quantity": 1}],
                },
            )

        self.assertEqual(response.status_code, 409)
        self.assertIn("price", response.json()["detail"])
