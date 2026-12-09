import os
import unittest
from unittest.mock import patch

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-signing-key-with-at-least-thirty-two-bytes"
os.environ["APP_ENV"] = "development"
os.environ["SEED_ADMIN"] = "true"
os.environ["ADMIN_BOOTSTRAP_ENABLED"] = "false"
os.environ.pop("CORS_ORIGINS", None)

from fastapi.testclient import TestClient
from sqlalchemy import select

from src.core.database import Base, SessionLocal, engine
from src.core.security import verify_password
from src.core.seed import seed_admin
from src.main import app
from src.models.staff import Staff, StaffRole


class BankingApiTest(unittest.TestCase):
    def setUp(self) -> None:
        self.addCleanup(engine.dispose)

    def test_root_and_health_endpoints_are_successful(self) -> None:
        with TestClient(app) as client:
            root = client.get("/")
            root_head = client.head("/")
            health = client.get("/health")
        self.assertEqual(root.status_code, 200)
        self.assertEqual(root.json()["status"], "ok")
        self.assertEqual(root_head.status_code, 200)
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json(), {"status": "ok"})

    def test_auth_accounts_transactions_beneficiaries_and_admin(self) -> None:
        with TestClient(app) as client:
            admin_login = client.post(
                "/api/admin/auth/login",
                json={"staff_id": "10000001", "password": "LocalOnly-Admin-456"},
            )
            self.assertEqual(admin_login.status_code, 200)
            self.assertEqual(admin_login.json()["staff"]["staff_id"], "10000001")
            self.assertEqual(admin_login.json()["staff"]["role"], "owner")
            self.assertNotIn("user", admin_login.json())
            invalid_staff_login = client.post(
                "/api/admin/auth/login",
                json={"staff_id": "10000001", "password": "Wrong-Staff-Password"},
            )
            self.assertEqual(invalid_staff_login.status_code, 401)
            admin_headers = {
                "Authorization": f"Bearer {admin_login.json()['access_token']}"
            }

            invalid_otp = client.post(
                "/api/auth/register",
                json={
                    "full_name": "Customer",
                    "nid_number": "1234567890",
                    "date_of_birth": "1990-01-02",
                    "phone_number": "01712345678",
                    "account_type": "savings",
                    "otp": "000000",
                    "pin": "654321",
                },
            )
            self.assertEqual(invalid_otp.status_code, 400)
            customer = self._register_and_login(client, "customer")
            receiver = self._register_and_login(client, "receiver")
            self.assertEqual(
                client.get("/api/accounts/me", headers=admin_headers).status_code, 401
            )
            # Customers can sign in with either generated Customer ID or phone number.
            self.assertRegex(customer["user"]["customer_id"], r"^\d{8}$")
            self.assertEqual(customer["user"]["kyc_status"], "pending")
            self.assertIsNone(receiver["user"]["email"])
            customer_account = client.get(
                "/api/accounts/me", headers=customer["headers"]
            ).json()
            receiver_account = client.get(
                "/api/accounts/me", headers=receiver["headers"]
            ).json()
            self.assertEqual(customer_account["account_type"], "savings")
            self.assertEqual(float(customer_account["balance"]), 1000.0)
            self.assertEqual(len(customer_account["account_number"]), 10)
            self.assertEqual(receiver_account["account_type"], "current")

            invalid_transfer_otp = client.post(
                "/api/transactions/transfer",
                headers=customer["headers"],
                json={
                    "receiver_account_number": receiver_account["account_number"],
                    "amount": "25.00",
                    "description": "invalid otp",
                    "otp": "000000",
                },
            )
            self.assertEqual(invalid_transfer_otp.status_code, 400)
            transfer = client.post(
                "/api/transactions/transfer",
                headers=customer["headers"],
                json={
                    "receiver_account_number": receiver_account["account_number"],
                    "amount": "25.00",
                    "description": "test transfer",
                    "otp": "482910",
                },
            )
            self.assertEqual(transfer.status_code, 201)
            self.assertEqual(transfer.json()["transaction_type"], "transfer")
            rejected_transfer = client.post(
                "/api/transactions/transfer",
                headers=customer["headers"],
                json={
                    "receiver_account_number": receiver_account["account_number"],
                    "amount": "5000.00",
                    "description": "insufficient funds",
                    "otp": "482910",
                },
            )
            self.assertEqual(rejected_transfer.status_code, 409)
            self.assertEqual(
                float(
                    client.get("/api/accounts/me", headers=customer["headers"]).json()[
                        "balance"
                    ]
                ),
                975.0,
            )

            deposit = client.post(
                "/api/transactions/request",
                headers=customer["headers"],
                json={
                    "transaction_type": "deposit",
                    "amount": "10.00",
                    "description": "test deposit",
                },
            )
            self.assertEqual(deposit.status_code, 201)
            self.assertEqual(deposit.json()["status"], "pending")
            self.assertIsNone(deposit.json()["sender_account_id"])
            self.assertEqual(
                deposit.json()["receiver_account_id"], customer_account["id"]
            )
            approval = client.patch(
                f"/api/admin/transactions/{deposit.json()['id']}/approve",
                headers=admin_headers,
                json={"approved": True},
            )
            self.assertEqual(approval.status_code, 200)
            self.assertEqual(approval.json()["status"], "completed")

            withdrawal = client.post(
                "/api/transactions/request",
                headers=customer["headers"],
                json={
                    "transaction_type": "withdraw",
                    "amount": "5.00",
                    "description": "test withdrawal",
                },
            )
            self.assertEqual(withdrawal.status_code, 201)
            self.assertEqual(
                withdrawal.json()["sender_account_id"], customer_account["id"]
            )
            self.assertIsNone(withdrawal.json()["receiver_account_id"])
            pending = client.get(
                "/api/admin/transactions/pending", headers=admin_headers
            )
            self.assertEqual(pending.status_code, 200)
            self.assertEqual([item["id"] for item in pending.json()], [withdrawal.json()["id"]])
            rejection = client.patch(
                f"/api/admin/transactions/{withdrawal.json()['id']}/approve",
                headers=admin_headers,
                json={"approved": False},
            )
            self.assertEqual(rejection.status_code, 200)
            self.assertEqual(rejection.json()["status"], "rejected")
            approved_withdrawal = client.post(
                "/api/transactions/request",
                headers=customer["headers"],
                json={
                    "transaction_type": "withdraw",
                    "amount": "5.00",
                    "description": "approved withdrawal",
                },
            )
            withdrawal_approval = client.patch(
                f"/api/admin/transactions/{approved_withdrawal.json()['id']}/approve",
                headers=admin_headers,
                json={"approved": True},
            )
            self.assertEqual(withdrawal_approval.status_code, 200)
            self.assertEqual(withdrawal_approval.json()["status"], "completed")
            self.assertEqual(
                float(
                    client.get("/api/accounts/me", headers=customer["headers"]).json()[
                        "balance"
                    ]
                ),
                980.0,
            )

            beneficiary = client.post(
                "/api/beneficiaries",
                headers=customer["headers"],
                json={
                    "beneficiary_account_number": receiver_account["account_number"],
                    "nickname": "Receiver",
                },
            )
            self.assertEqual(beneficiary.status_code, 201)
            beneficiary_id = beneficiary.json()["id"]
            updated = client.patch(
                f"/api/beneficiaries/{beneficiary_id}",
                headers=customer["headers"],
                json={"nickname": "Updated receiver"},
            )
            self.assertEqual(updated.status_code, 200)
            self.assertEqual(updated.json()["nickname"], "Updated receiver")
            self.assertEqual(
                client.delete(
                    f"/api/beneficiaries/{beneficiary_id}",
                    headers=customer["headers"],
                ).status_code,
                204,
            )

            history = client.get(
                "/api/transactions/history", headers=customer["headers"]
            )
            self.assertEqual(history.status_code, 200)
            self.assertEqual(len(history.json()), 4)
            users = client.get("/api/admin/users", headers=admin_headers)
            self.assertEqual(users.status_code, 200)
            self.assertTrue(users.json()[0]["account"]["account_number"])
            self.assertEqual(
                client.get("/api/admin/users", headers=customer["headers"]).status_code,
                401,
            )
            status_update = client.patch(
                f"/api/admin/accounts/{receiver_account['id']}/status",
                headers=admin_headers,
                json={"status": "frozen"},
            )
            self.assertEqual(status_update.status_code, 200)
            self.assertEqual(status_update.json()["status"], "frozen")

    def test_admin_seed_is_disabled_in_production(self) -> None:
        Base.metadata.create_all(bind=engine)
        with (
            patch("src.core.seed.APP_ENV", "production"),
            patch("src.core.seed.SEED_ADMIN", True),
            patch("src.core.seed.ADMIN_BOOTSTRAP_ENABLED", False),
            SessionLocal() as db,
        ):
            seed_admin(db)
            self.assertIsNone(
                db.scalar(select(Staff.id).where(Staff.staff_id == "10000001"))
            )

    def test_production_demo_mode_gates_registration_and_transfers(self) -> None:
        with TestClient(app) as client:
            registration_data = {
                "full_name": "Demo Customer",
                "nid_number": "1234567890",
                "date_of_birth": "1990-01-02",
                "phone_number": "01712345678",
                "account_type": "savings",
                "otp": "482910",
                "pin": "654321",
            }
            with (
                patch("src.features.auth.routes.APP_ENV", "production"),
                patch("src.features.auth.routes.DEMO_MODE", False),
            ):
                blocked_registration = client.post(
                    "/api/auth/register", json=registration_data
                )
            self.assertEqual(blocked_registration.status_code, 503)

            with (
                patch("src.features.auth.routes.APP_ENV", "production"),
                patch("src.features.auth.routes.DEMO_MODE", True),
            ):
                customer = self._register_and_login(client, "customer")
                receiver_registration = client.post(
                    "/api/auth/register",
                    json={
                        **registration_data,
                        "full_name": "Demo Receiver",
                        "nid_number": "12345678901234567",
                        "phone_number": "01812345678",
                        "account_type": "current",
                    },
                )
            self.assertEqual(receiver_registration.status_code, 201)
            receiver_number = receiver_registration.json()["account"]["account_number"]

            transfer_data = {
                "receiver_account_number": receiver_number,
                "amount": "10.00",
                "description": "production demo transfer",
                "otp": "482910",
            }
            with (
                patch("src.features.transactions.routes.APP_ENV", "production"),
                patch("src.features.transactions.routes.DEMO_MODE", False),
            ):
                blocked_transfer = client.post(
                    "/api/transactions/transfer",
                    headers=customer["headers"],
                    json=transfer_data,
                )
            self.assertEqual(blocked_transfer.status_code, 503)

            with (
                patch("src.features.transactions.routes.APP_ENV", "production"),
                patch("src.features.transactions.routes.DEMO_MODE", True),
            ):
                transfer = client.post(
                    "/api/transactions/transfer",
                    headers=customer["headers"],
                    json=transfer_data,
                )
            self.assertEqual(transfer.status_code, 201)

    def test_deployed_frontend_origins_are_allowed_for_login_preflight(self) -> None:
        for origin in ("https://webebank.netlify.app", "https://webebank.vercel.app"):
            with self.subTest(origin=origin), TestClient(app) as client:
                response = client.options(
                    "/api/admin/auth/login",
                    headers={
                        "Origin": origin,
                        "Access-Control-Request-Method": "POST",
                        "Access-Control-Request-Headers": "content-type",
                    },
                )
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["access-control-allow-origin"], origin)

    def test_production_admin_bootstrap_creates_one_verified_admin(self) -> None:
        Base.metadata.create_all(bind=engine)
        with (
            patch("src.core.seed.APP_ENV", "production"),
            patch("src.core.seed.ADMIN_BOOTSTRAP_ENABLED", True),
            patch("src.core.seed.ADMIN_BOOTSTRAP_FULL_NAME", "Webebank Administrator"),
            patch("src.core.seed.ADMIN_BOOTSTRAP_STAFF_ID", "10000001"),
            patch("src.core.seed.ADMIN_BOOTSTRAP_ROLE", "owner"),
            patch("src.core.seed.ADMIN_BOOTSTRAP_PASSWORD", "Secure-Staff-Password-987"),
            SessionLocal() as db,
        ):
            seed_admin(db)
            admin = db.scalar(select(Staff).where(Staff.staff_id == "10000001"))
            self.assertIsNotNone(admin)
            self.assertEqual(admin.role, StaffRole.OWNER)
            self.assertTrue(verify_password("Secure-Staff-Password-987", admin.hashed_password))

            seed_admin(db)
            staff_count = len(db.scalars(select(Staff)).all())
            self.assertEqual(staff_count, 1)

    @staticmethod
    def _register_and_login(client: TestClient, local_part: str) -> dict[str, object]:
        customer = local_part == "customer"
        phone_number = "01712345678" if customer else "01812345678"
        nid_number = "1234567890" if customer else "12345678901234567"
        email = f"{local_part}@example.com" if customer else None
        account_type = "savings" if customer else "current"
        registration = client.post(
            "/api/auth/register",
            json={
                "full_name": local_part.title(),
                "nid_number": nid_number,
                "date_of_birth": "1990-01-02",
                "phone_number": phone_number,
                "account_type": account_type,
                "email": email,
                "otp": "482910",
                "pin": "654321",
            },
        )
        if registration.status_code != 201:
            raise AssertionError(registration.text)
        registered_user = registration.json()["user"]
        login = client.post(
            "/api/auth/login",
            json={
                "identifier": registered_user["customer_id"] if customer else phone_number,
                "pin": "654321",
            },
        )
        if login.status_code != 200:
            raise AssertionError(login.text)
        return {
            "user": registered_user,
            "account": registration.json()["account"],
            "headers": {"Authorization": f"Bearer {login.json()['access_token']}"},
        }
