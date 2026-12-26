import pytest
from fastapi.testclient import TestClient

import backend.main as main
from backend.main import app
from backend.services.repairability import CRITERIA_WEIGHTS, assess_repairability


client = TestClient(app)
COMPLETE_CRITERIA = {key: 7 for key in CRITERIA_WEIGHTS}


@pytest.mark.parametrize(
    "appliance_id",
    [
        "ceiling_fan",
        "washing_machine",
        "refrigerator",
        "water_purifier",
        "television",
    ],
)
def test_assessment_accepts_each_supported_appliance(appliance_id):
    appliance = client.get(f"/api/appliances/{appliance_id}").json()
    response = client.post(
        "/api/assess",
        json={
            "appliance_id": appliance_id,
            "symptoms": appliance["common_symptoms"][0],
            "appliance_age_years": 2,
            "appliance_condition": "good",
            "safety_concern": False,
            "repairability_criteria": COMPLETE_CRITERIA,
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["appliance_id"] == appliance_id
    assert result["repairability_assessment"]["status"] == "success"
    assert result["repairability_assessment"]["repairability_score"] == 7


def test_unknown_criterion_returns_incomplete_data_without_a_score():
    criteria = {**COMPLETE_CRITERIA, "ease_of_repair": None}
    result = assess_repairability(criteria)

    assert result["status"] == "insufficient_data"
    assert result["repairability_score"] is None
    assert result["repairability_rating"] is None
    assert result["weighted_contributions"] == {}
    assert result["missing_criteria"] == ["ease_of_repair"]
    assert "ease_of_repair" not in result["criteria_scores"]

    response = client.post(
        "/api/assess",
        json={
            "appliance_id": "ceiling_fan",
            "symptoms": "Fan hums but does not start",
            "appliance_age_years": 2,
            "appliance_condition": "good",
            "safety_concern": False,
            "repairability_criteria": criteria,
        },
    )
    assert response.status_code == 200
    result = response.json()
    assert result["repairability_assessment"]["status"] == "insufficient_data"
    assert result["repairability_assessment"]["repairability_score"] is None
    assert result["cost_estimation"] is not None
    assert any("score is unavailable" in warning for warning in result["decision"]["warnings"])


def test_safety_concern_keeps_the_safety_override_active():
    response = client.post(
        "/api/assess",
        json={
            "appliance_id": "ceiling_fan",
            "symptoms": "Smoke is coming from the fan",
            "appliance_age_years": 2,
            "appliance_condition": "good",
            "safety_concern": True,
            "repairability_criteria": COMPLETE_CRITERIA,
        },
    )

    assert response.status_code == 200
    assert response.json()["decision"]["status"] == "safety_override"


@pytest.mark.parametrize(
    "overrides",
    [
        {"appliance_age_years": -1},
        {"symptoms": "   "},
    ],
)
def test_assessment_rejects_invalid_age_and_empty_symptoms(overrides):
    request = {
        "appliance_id": "ceiling_fan",
        "symptoms": "Fan hums but does not start",
        "appliance_age_years": 2,
        "appliance_condition": "good",
        "safety_concern": False,
        "repairability_criteria": COMPLETE_CRITERIA,
    }

    response = client.post("/api/assess", json={**request, **overrides})

    assert response.status_code == 422


def test_invalid_knowledge_base_lifespan_is_rejected(monkeypatch):
    appliance = main._find_appliance("ceiling_fan")
    invalid_appliance = {**appliance, "typical_lifespan_years": 0}
    monkeypatch.setattr(main, "_find_appliance", lambda _: invalid_appliance)

    response = client.post(
        "/api/assess",
        json={
            "appliance_id": "ceiling_fan",
            "symptoms": "Fan hums but does not start",
            "appliance_age_years": 2,
            "appliance_condition": "good",
            "safety_concern": False,
            "repairability_criteria": COMPLETE_CRITERIA,
        },
    )

    assert response.status_code == 503
    assert "lifespan" in response.json()["detail"].lower()
