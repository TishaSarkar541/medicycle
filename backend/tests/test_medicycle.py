"""End-to-end pytest suite covering Google OAuth session auth, RBAC, FEFO, ML forecasting, and LP transfers."""

from datetime import date, timedelta
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import Settings, get_settings
from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_database(db, force=False)
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    def override_settings():
        return Settings(
            database_url="sqlite://",
            google_client_id="test-client-id.apps.googleusercontent.com",
            session_secret="test-secret-key",
        )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = override_settings

    yield TestClient(app)

    app.dependency_overrides.clear()


def _sign_in_as(client: TestClient, sub: str, email: str, name: str):
    fake_claims = {
        "sub": sub,
        "email": email,
        "email_verified": True,
        "name": name,
        "picture": "https://example.com/avatar.png",
    }
    with patch("app.auth.google_id_token.verify_oauth2_token", return_value=fake_claims):
        resp = client.post("/api/auth/google", json={"credential": "fake-google-id-token-jwt"})
    return resp


def test_public_impact_returns_live_seeded_metrics(client: TestClient):
    resp = client.get("/api/analytics/public-impact")
    assert resp.status_code == 200
    data = resp.json()
    assert data["metrics"]["active_batches"] > 0
    assert data["metrics"]["units_tracked"] > 0
    assert data["metrics"]["partner_clinics"] == 6
    assert len(data["branches"]) == 6
    assert len(data["top_routes"]) > 0


def test_google_auth_first_user_admin_and_second_user_pharmacist_rbac(client: TestClient):
    # Unauthenticated access to protected route fails
    assert client.get("/api/auth/me").status_code == 401

    # First Google sign-in becomes Admin
    r1 = _sign_in_as(client, "sub-1", "alice@hospital.org", "Alice Admin")
    assert r1.status_code == 200
    assert r1.json()["role"] == "Admin"
    assert client.get("/api/auth/me").json()["email"] == "alice@hospital.org"

    # Admin can list users
    assert client.get("/api/auth/users").status_code == 200

    # Logout revokes session
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/auth/me").status_code == 401

    # Second Google sign-in becomes Pharmacist
    r2 = _sign_in_as(client, "sub-2", "bob@clinic.org", "Bob Pharmacist")
    assert r2.status_code == 200
    assert r2.json()["role"] == "Pharmacist"

    # Pharmacist cannot access Admin-only /api/auth/users
    assert client.get("/api/auth/users").status_code == 403


def test_fefo_dispensing_picks_earliest_expiring_batch_first(client: TestClient):
    _sign_in_as(client, "sub-1", "alice@hospital.org", "Alice Admin")
    today = date.today()

    # Create two batches for Medicine 5 at Branch 2 with different expiry dates
    b_later = client.post(
        "/api/batches",
        json={
            "medicine_id": 5,
            "branch_id": 2,
            "batch_number": "FEFO-LATER",
            "initial_quantity": 50,
            "unit_cost": 10.0,
            "manufacture_date": (today - timedelta(days=30)).isoformat(),
            "expiry_date": (today + timedelta(days=180)).isoformat(),
        },
    )
    assert b_later.status_code == 201

    b_sooner = client.post(
        "/api/batches",
        json={
            "medicine_id": 5,
            "branch_id": 2,
            "batch_number": "FEFO-SOONER",
            "initial_quantity": 20,
            "unit_cost": 10.0,
            "manufacture_date": (today - timedelta(days=30)).isoformat(),
            "expiry_date": (today + timedelta(days=25)).isoformat(),
        },
    )
    assert b_sooner.status_code == 201

    # Dispense 30 units -> should consume all 20 from FEFO-SOONER and 10 from FEFO-LATER
    disp = client.post(
        "/api/dispense",
        json={"medicine_id": 5, "branch_id": 2, "quantity": 30},
    )
    assert disp.status_code == 200
    allocs = disp.json()["allocations"]
    assert allocs[0]["batch_number"] == "FEFO-SOONER"
    assert allocs[0]["quantity_taken"] == 20
    assert allocs[0]["remaining_in_batch"] == 0
    assert allocs[1]["batch_number"] == "FEFO-LATER"
    assert allocs[1]["quantity_taken"] == 10
    assert allocs[1]["remaining_in_batch"] == 40


def test_ml_forecast_and_lp_transfer_execution_and_copilot(client: TestClient):
    _sign_in_as(client, "sub-1", "alice@hospital.org", "Alice Admin")

    # Dashboard live analytics
    dash = client.get("/api/analytics/dashboard")
    assert dash.status_code == 200
    assert dash.json()["kpis"]["active_batches"] > 0

    # Pair forecast
    fc = client.get("/api/analytics/forecast?medicine_id=1&branch_id=2")
    assert fc.status_code == 200
    fc_data = fc.json()
    assert fc_data["predicted_daily_demand"] > 0
    assert len(fc_data["forecast_series"]) == 14

    # LP Transfer recommendations and atomic execution
    tr = client.get("/api/transfers")
    assert tr.status_code == 200
    recs = tr.json()["recommended"]
    assert len(recs) > 0

    first_rec = recs[0]
    exec_resp = client.post("/api/transfers/execute", json=first_rec)
    assert exec_resp.status_code == 200
    assert exec_resp.json()["status"] == "Completed"

    # Copilot live query
    cop = client.post(
        "/api/copilot/query",
        json={"question": "Which batches will expire unused soon?"},
    )
    assert cop.status_code == 200
    assert len(cop.json()["answer"]) > 20
