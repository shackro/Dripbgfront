from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator
from contextlib import contextmanager

from app.config import Settings

ROLES = {"manager", "cashier", "kitchen"}
ORDER_STATUSES = {"pending", "preparing", "ready", "served"}
PAYMENT_METHODS = {"cash", "manual_mpesa"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def _connect(settings: Settings) -> Iterator[sqlite3.Connection]:
    database_path = Path(settings.operations_db_path)
    database_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(database_path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA journal_mode = WAL")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def initialize_database(settings: Settings) -> None:
    with _connect(settings) as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS staff_users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                display_name TEXT NOT NULL,
                role TEXT NOT NULL CHECK (role IN ('manager', 'cashier', 'kitchen')),
                password_hash TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                idempotency_key TEXT UNIQUE,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                customer_phone TEXT NOT NULL,
                fulfillment TEXT NOT NULL,
                table_id TEXT NOT NULL DEFAULT '',
                delivery_address TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'preparing', 'ready', 'served')),
                served_at TEXT,
                payment_status TEXT NOT NULL DEFAULT 'unpaid'
                    CHECK (payment_status IN ('unpaid', 'paid')),
                payment_method TEXT,
                channel TEXT NOT NULL,
                total REAL NOT NULL,
                items_json TEXT NOT NULL,
                created_by TEXT
            );
            CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
            CREATE TABLE IF NOT EXISTS menu_overrides (
                document_id TEXT PRIMARY KEY,
                is_available INTEGER NOT NULL,
                changed_at TEXT NOT NULL,
                changed_by TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS promotions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                badge_text TEXT NOT NULL DEFAULT '',
                schedule TEXT NOT NULL DEFAULT '',
                is_active INTEGER NOT NULL DEFAULT 1,
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                changed_by TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS payment_ledger (
                id TEXT PRIMARY KEY,
                order_id TEXT NOT NULL REFERENCES orders(id),
                amount REAL NOT NULL,
                method TEXT NOT NULL CHECK (method IN ('cash', 'manual_mpesa')),
                receipt_reference TEXT NOT NULL DEFAULT '',
                recorded_at TEXT NOT NULL,
                recorded_by TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS audit_log (
                id TEXT PRIMARY KEY,
                actor TEXT NOT NULL,
                action TEXT NOT NULL,
                resource_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                details_json TEXT NOT NULL
            );
            """
        )
        if settings.staff_admin_email and settings.staff_admin_password and settings.operations_jwt_secret:
            if len(settings.staff_admin_password) < 12:
                raise ValueError("STAFF_ADMIN_PASSWORD must be at least 12 characters.")
            if not connection.execute("SELECT 1 FROM staff_users LIMIT 1").fetchone():
                connection.execute(
                    """INSERT INTO staff_users
                       (id, email, display_name, role, password_hash, active, created_at)
                       VALUES (?, ?, ?, 'manager', ?, 1, ?)""",
                    (
                        str(uuid.uuid4()),
                        settings.staff_admin_email.strip().lower(),
                        "Branch Manager",
                        hash_password(settings.staff_admin_password),
                        _now(),
                    ),
                )


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
    return f"{salt.hex()}:{digest.hex()}"


def verify_password(password: str, encoded_hash: str) -> bool:
    try:
        salt_hex, digest_hex = encoded_hash.split(":", maxsplit=1)
        expected = bytes.fromhex(digest_hex)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 310_000)
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(actual, expected)


def _user_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "email": row["email"],
        "displayName": row["display_name"],
        "role": row["role"],
        "active": bool(row["active"]),
        "createdAt": row["created_at"],
    }


def authenticate_staff(settings: Settings, email: str, password: str) -> dict[str, Any] | None:
    with _connect(settings) as connection:
        row = connection.execute(
            "SELECT * FROM staff_users WHERE email = ? COLLATE NOCASE AND active = 1",
            (email.strip(),),
        ).fetchone()
    if not row or not verify_password(password, row["password_hash"]):
        return None
    return _user_dict(row)


def get_staff_user(settings: Settings, user_id: str) -> dict[str, Any] | None:
    with _connect(settings) as connection:
        row = connection.execute("SELECT * FROM staff_users WHERE id = ?", (user_id,)).fetchone()
    return _user_dict(row) if row else None


def list_staff(settings: Settings) -> list[dict[str, Any]]:
    with _connect(settings) as connection:
        rows = connection.execute(
            "SELECT * FROM staff_users ORDER BY created_at, email"
        ).fetchall()
    return [_user_dict(row) for row in rows]


def create_staff(
    settings: Settings,
    email: str,
    display_name: str,
    role: str,
    password: str,
    actor: str,
) -> dict[str, Any]:
    if role not in ROLES:
        raise ValueError("Role must be manager, cashier, or kitchen.")
    if len(password) < 12:
        raise ValueError("Staff passwords must be at least 12 characters.")
    user_id = str(uuid.uuid4())
    with _connect(settings) as connection:
        connection.execute(
            """INSERT INTO staff_users
               (id, email, display_name, role, password_hash, active, created_at)
               VALUES (?, ?, ?, ?, ?, 1, ?)""",
            (user_id, email.strip().lower(), display_name.strip(), role, hash_password(password), _now()),
        )
        _audit(connection, actor, "staff.created", user_id, {"email": email, "role": role})
        row = connection.execute("SELECT * FROM staff_users WHERE id = ?", (user_id,)).fetchone()
    return _user_dict(row)


def set_staff_active(settings: Settings, user_id: str, active: bool, actor: str) -> dict[str, Any] | None:
    with _connect(settings) as connection:
        connection.execute("UPDATE staff_users SET active = ? WHERE id = ?", (int(active), user_id))
        if connection.total_changes == 0:
            return None
        _audit(connection, actor, "staff.updated", user_id, {"active": active})
        row = connection.execute("SELECT * FROM staff_users WHERE id = ?", (user_id,)).fetchone()
    return _user_dict(row) if row else None


def _audit(connection: sqlite3.Connection, actor: str, action: str, resource_id: str, details: dict[str, Any]) -> None:
    connection.execute(
        "INSERT INTO audit_log (id, actor, action, resource_id, created_at, details_json) VALUES (?, ?, ?, ?, ?, ?)",
        (str(uuid.uuid4()), actor, action, resource_id, _now(), json.dumps(details)),
    )


def serialize_order(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "servedAt": row["served_at"],
        "customerName": row["customer_name"],
        "customerPhone": row["customer_phone"],
        "fulfillment": row["fulfillment"],
        "tableId": row["table_id"],
        "deliveryAddress": row["delivery_address"],
        "status": row["status"],
        "paymentStatus": row["payment_status"],
        "paymentMethod": row["payment_method"],
        "channel": row["channel"],
        "total": row["total"],
        "items": json.loads(row["items_json"]),
    }


def create_order(
    settings: Settings,
    payload: dict[str, Any],
    priced_items: list[dict[str, Any]],
    total: float,
    channel: str,
    actor: str | None,
    idempotency_key: str | None,
) -> dict[str, Any]:
    with _connect(settings) as connection:
        connection.execute("BEGIN IMMEDIATE")
        if idempotency_key:
            existing = connection.execute(
                "SELECT * FROM orders WHERE idempotency_key = ?", (idempotency_key,)
            ).fetchone()
            if existing:
                return serialize_order(existing)
        order_id = f"DRP-{uuid.uuid4().hex[:10].upper()}"
        now = _now()
        connection.execute(
            """INSERT INTO orders
               (id, idempotency_key, created_at, updated_at, customer_name, customer_phone,
               fulfillment, table_id, delivery_address, status, served_at, payment_status,
                payment_method, channel, total, items_json, created_by)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, 'unpaid', NULL, ?, ?, ?, ?)""",
            (
                order_id,
                idempotency_key,
                now,
                now,
                payload["customerName"].strip(),
                payload["customerPhone"].strip(),
                payload["fulfillment"],
                payload.get("tableId", "").strip(),
                payload.get("deliveryAddress", "").strip(),
                channel,
                total,
                json.dumps(priced_items),
                actor,
            ),
        )
        _audit(connection, actor or "customer", "order.created", order_id, {"channel": channel})
        row = connection.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return serialize_order(row)


def list_orders(settings: Settings, status: str | None = None) -> list[dict[str, Any]]:
    with _connect(settings) as connection:
        if status:
            rows = connection.execute(
                "SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC", (status,)
            ).fetchall()
        else:
            rows = connection.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()
    return [serialize_order(row) for row in rows]


def get_order(settings: Settings, order_id: str) -> dict[str, Any] | None:
    with _connect(settings) as connection:
        row = connection.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return serialize_order(row) if row else None


def set_order_status(settings: Settings, order_id: str, status: str, actor: str) -> dict[str, Any] | None:
    if status not in ORDER_STATUSES:
        raise ValueError("Invalid order status.")
    with _connect(settings) as connection:
        row = connection.execute("SELECT status FROM orders WHERE id = ?", (order_id,)).fetchone()
        if not row:
            return None
        transitions = {
            "pending": {"preparing"},
            "preparing": {"ready"},
            "ready": {"served"},
            "served": set(),
        }
        if status != row["status"] and status not in transitions[row["status"]]:
            raise ValueError(f"Cannot move an order from {row['status']} to {status}.")
        now = _now()
        connection.execute(
            "UPDATE orders SET status = ?, served_at = ?, updated_at = ? WHERE id = ?",
            (status, now if status == "served" else None, now, order_id),
        )
        _audit(connection, actor, "order.status_changed", order_id, {"status": status})
    return get_order(settings, order_id)


def record_payment(
    settings: Settings,
    order_id: str,
    method: str,
    receipt_reference: str,
    actor: str,
) -> dict[str, Any] | None:
    if method not in PAYMENT_METHODS:
        raise ValueError("Payment method must be cash or manual_mpesa.")
    with _connect(settings) as connection:
        row = connection.execute("SELECT total, payment_status FROM orders WHERE id = ?", (order_id,)).fetchone()
        if not row:
            return None
        if row["payment_status"] == "paid":
            raise ValueError("This order is already marked paid.")
        connection.execute(
            "UPDATE orders SET payment_status = 'paid', payment_method = ?, updated_at = ? WHERE id = ?",
            (method, _now(), order_id),
        )
        connection.execute(
            """INSERT INTO payment_ledger
               (id, order_id, amount, method, receipt_reference, recorded_at, recorded_by)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (str(uuid.uuid4()), order_id, row["total"], method, receipt_reference.strip(), _now(), actor),
        )
        _audit(connection, actor, "payment.manually_recorded", order_id, {"method": method})
    return get_order(settings, order_id)


def list_payment_ledger(settings: Settings) -> list[dict[str, Any]]:
    with _connect(settings) as connection:
        rows = connection.execute(
            """SELECT payment_ledger.*, orders.customer_name, orders.customer_phone
               FROM payment_ledger JOIN orders ON orders.id = payment_ledger.order_id
               ORDER BY payment_ledger.recorded_at DESC"""
        ).fetchall()
    return [
        {
            "id": row["id"],
            "orderId": row["order_id"],
            "customerName": row["customer_name"],
            "customerPhone": row["customer_phone"],
            "amount": row["amount"],
            "method": row["method"],
            "receiptReference": row["receipt_reference"],
            "recordedAt": row["recorded_at"],
            "recordedBy": row["recorded_by"],
        }
        for row in rows
    ]


def get_menu_overrides(settings: Settings) -> dict[str, bool]:
    initialize_database(settings)
    with _connect(settings) as connection:
        rows = connection.execute("SELECT document_id, is_available FROM menu_overrides").fetchall()
    return {row["document_id"]: bool(row["is_available"]) for row in rows}


def set_menu_availability(settings: Settings, document_id: str, available: bool, actor: str) -> None:
    with _connect(settings) as connection:
        connection.execute(
            """INSERT INTO menu_overrides (document_id, is_available, changed_at, changed_by)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(document_id) DO UPDATE SET
               is_available = excluded.is_available, changed_at = excluded.changed_at,
               changed_by = excluded.changed_by""",
            (document_id, int(available), _now(), actor),
        )
        _audit(connection, actor, "menu.availability_changed", document_id, {"is_available": available})


def _promotion_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "badgeText": row["badge_text"],
        "schedule": row["schedule"],
        "isActive": bool(row["is_active"]),
        "sortOrder": row["sort_order"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def list_promotions(settings: Settings, active_only: bool = False) -> list[dict[str, Any]]:
    initialize_database(settings)
    query = "SELECT * FROM promotions"
    if active_only:
        query += " WHERE is_active = 1"
    query += " ORDER BY sort_order, title COLLATE NOCASE"
    with _connect(settings) as connection:
        rows = connection.execute(query).fetchall()
    return [_promotion_dict(row) for row in rows]


def save_promotion(
    settings: Settings,
    title: str,
    description: str,
    badge_text: str,
    schedule: str,
    active: bool,
    sort_order: int,
    actor: str,
    promotion_id: str | None = None,
) -> dict[str, Any]:
    promotion_id = promotion_id or str(uuid.uuid4())
    now = _now()
    with _connect(settings) as connection:
        if connection.execute("SELECT 1 FROM promotions WHERE id = ?", (promotion_id,)).fetchone():
            connection.execute(
                """UPDATE promotions SET title = ?, description = ?, badge_text = ?,
                   schedule = ?, is_active = ?, sort_order = ?, updated_at = ?, changed_by = ?
                   WHERE id = ?""",
                (title.strip(), description.strip(), badge_text.strip(), schedule.strip(),
                 int(active), sort_order, now, actor, promotion_id),
            )
            action = "promotion.updated"
        else:
            connection.execute(
                """INSERT INTO promotions
                   (id, title, description, badge_text, schedule, is_active, sort_order,
                    created_at, updated_at, changed_by)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (promotion_id, title.strip(), description.strip(), badge_text.strip(),
                 schedule.strip(), int(active), sort_order, now, now, actor),
            )
            action = "promotion.created"
        _audit(connection, actor, action, promotion_id, {"is_active": active})
        row = connection.execute("SELECT * FROM promotions WHERE id = ?", (promotion_id,)).fetchone()
    return _promotion_dict(row)


def public_promotions(settings: Settings) -> list[dict[str, Any]]:
    return [
        {
            "id": promo["id"],
            "documentId": promo["id"],
            "title": promo["title"],
            "description": promo["description"],
            "price": None,
            "badge_text": promo["badgeText"] or None,
            "image": None,
            "is_active": promo["isActive"],
            "sort_order": promo["sortOrder"],
            "restaurant_id": settings.restaurant_id or "",
        }
        for promo in list_promotions(settings, active_only=True)
    ]
