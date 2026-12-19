"""API integration tests covering public prediction, auth, RBAC, patients, screenings, and dashboard."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Use isolated test SQLite database
TEST_DB = Path(__file__).resolve().parent / "test_screening.db"
if TEST_DB.exists():
    TEST_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["APP_ENV"] = "test"

from app.db.session import engine
from app.main import app


@pytest.fixture(scope="module")
def client() -> TestClient:
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()


def get_token(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health_and_models(client: TestClient) -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["models_loaded"] is True

    res_models = client.get("/api/v1/models")
    assert res_models.status_code == 200
    assert res_models.json()["algorithm"] == "DecisionTreeClassifier"


def test_public_quick_and_full_prediction(client: TestClient) -> None:
    quick_res = client.post(
        "/api/v1/screenings/predict",
        json={
            "screening_type": "quick",
            "features": {"HighBP": 1, "GenHlth": 4, "BMI": 32, "Age": 9, "HighChol": 1},
        },
    )
    assert quick_res.status_code == 200
    data = quick_res.json()
    assert data["prediction"] in (0, 1)
    assert "bukan diagnosis medis" in data["disclaimer"].lower()

    full_res = client.post(
        "/api/v1/screenings/predict",
        json={
            "screening_type": "full",
            "features": {
                "HighBP": 1, "HighChol": 1, "CholCheck": 1, "BMI": 32, "Smoker": 0,
                "Stroke": 0, "HeartDiseaseorAttack": 0, "PhysActivity": 1, "Fruits": 1,
                "Veggies": 1, "HvyAlcoholConsump": 0, "AnyHealthcare": 1, "NoDocbcCost": 0,
                "GenHlth": 3, "MentHlth": 0, "PhysHlth": 0, "DiffWalk": 0, "Sex": 1,
                "Age": 9, "Education": 6, "Income": 8,
            },
        },
    )
    assert full_res.status_code == 200
    assert full_res.json()["model"]["key"] == "decision_tree_full"


def test_invalid_inputs_rejected(client: TestClient) -> None:
    # Missing feature
    r1 = client.post(
        "/api/v1/screenings/predict",
        json={"screening_type": "quick", "features": {"HighBP": 1}},
    )
    assert r1.status_code == 422

    # Invalid binary value HighBP=2
    r2 = client.post(
        "/api/v1/screenings/predict",
        json={"screening_type": "quick", "features": {"HighBP": 2, "GenHlth": 3, "BMI": 25, "Age": 5, "HighChol": 0}},
    )
    assert r2.status_code == 422

    # Invalid Age=15
    r3 = client.post(
        "/api/v1/screenings/predict",
        json={"screening_type": "quick", "features": {"HighBP": 0, "GenHlth": 3, "BMI": 25, "Age": 15, "HighChol": 0}},
    )
    assert r3.status_code == 422

    # Unknown screening_type
    r4 = client.post(
        "/api/v1/screenings/predict",
        json={"screening_type": "ultra", "features": {}},
    )
    assert r4.status_code == 422


def test_internal_endpoints_require_auth_and_rbac(client: TestClient) -> None:
    assert client.get("/api/v1/patients").status_code == 401
    assert client.get("/api/v1/dashboard/summary").status_code == 401

    staff_token = get_token(client, "staff@screening-demo.org", "Staff123!ChangeMe")
    # Staff cannot access admin users
    r_forbidden = client.get("/api/v1/admin/users", headers={"Authorization": f"Bearer {staff_token}"})
    assert r_forbidden.status_code == 403

    admin_token = get_token(client, "admin@screening-demo.org", "Admin123!ChangeMe")
    r_admin = client.get("/api/v1/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
    assert r_admin.status_code == 200
    assert len(r_admin.json()) >= 2


def test_staff_patient_and_stored_screening_flow(client: TestClient) -> None:
    staff_token = get_token(client, "staff@screening-demo.org", "Staff123!ChangeMe")
    headers = {"Authorization": f"Bearer {staff_token}"}

    # Create patient
    p_res = client.post(
        "/api/v1/patients",
        headers=headers,
        json={"display_name": "Budi Santoso (Demo)", "consent_recorded": True},
    )
    assert p_res.status_code == 201, p_res.text
    patient = p_res.json()
    patient_id = patient["id"]
    assert patient["id"] == 1
    assert patient["patient_code"] == "PT-000001"

    update_res = client.patch(
        f"/api/v1/patients/{patient_id}",
        headers=headers,
        json={
            "display_name": "Budi Santoso (Diperbarui)",
            "birth_date": "1990-05-12",
            "contact": "081234567890",
        },
    )
    assert update_res.status_code == 200, update_res.text
    assert update_res.json()["display_name"] == "Budi Santoso (Diperbarui)"
    assert update_res.json()["birth_date"] == "1990-05-12"
    assert update_res.json()["contact"] == "081234567890"

    clear_birth_date_res = client.patch(
        f"/api/v1/patients/{patient_id}",
        headers=headers,
        json={"birth_date": None},
    )
    assert clear_birth_date_res.status_code == 200, clear_birth_date_res.text
    assert clear_birth_date_res.json()["birth_date"] is None

    second_res = client.post(
        "/api/v1/patients",
        headers=headers,
        json={"display_name": "Citra Dewi (Demo)", "consent_recorded": True},
    )
    assert second_res.status_code == 201, second_res.text
    assert second_res.json()["id"] == 2
    assert second_res.json()["patient_code"] == "PT-000002"

    # Create stored screening
    s_res = client.post(
        "/api/v1/screenings",
        headers=headers,
        json={
            "patient_id": patient_id,
            "screening_type": "quick",
            "features": {"HighBP": 1, "GenHlth": 4, "BMI": 32, "Age": 9, "HighChol": 1},
            "notes": "Demo skrining awal",
        },
    )
    assert s_res.status_code == 201, s_res.text
    screening_id = s_res.json()["id"]

    # Verify history & detail
    hist = client.get(f"/api/v1/patients/{patient_id}/screenings", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()) == 1

    detail = client.get(f"/api/v1/screenings/{screening_id}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["answers"]["HighBP"] == 1

    # Dashboard summary
    dash = client.get("/api/v1/dashboard/summary", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["total_screenings"] >= 1
