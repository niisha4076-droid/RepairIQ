import pytest
from fastapi.testclient import TestClient

import backend.main as main
from backend.main import app
from backend.services.repairability import CRITERIA_WEIGHTS, assess_repairability


client = TestClient(app)
COMPLETE_CRITERIA = {key: 7 for key in CRITERIA_WEIGHTS}


def assessment_request(appliance_id="ceiling_fan", **overrides):
    request = {
        "appliance_id": appliance_id,
        "symptoms": "Fan hums but does not start",
        "appliance_age_years": 2,
        "appliance_condition": "good",
        "safety_concern": False,
    }
    request.update(overrides)
    return request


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
def test_assessment_without_manual_repairability_ratings(appliance_id):
    appliance = client.get(f"/api/appliances/{appliance_id}").json()
    response = client.post(
        "/api/assess",
        json=assessment_request(
            appliance_id,
            symptoms=appliance["common_symptoms"][0],
        ),
    )

    assert response.status_code == 200
    result = response.json()
    repairability = result["repairability_assessment"]
    assert result["appliance_id"] == appliance_id
    assert repairability["status"] == "insufficient_data"
    assert repairability["repairability_score"] is None
    assert repairability["repairability_rating"] is None
    assert repairability["criteria_scores"] == {}
    assert set(repairability["missing_criteria"]) == set(CRITERIA_WEIGHTS)
    assert "Insufficient verified data" in repairability["message"]


def test_repairability_service_keeps_future_weighted_scoring():
    result = assess_repairability(COMPLETE_CRITERIA)

    assert result["status"] == "success"
    assert result["repairability_score"] == 7


def test_repairability_service_keeps_missing_criteria_unknown():
    criteria = {**COMPLETE_CRITERIA, "ease_of_repair": None}
    result = assess_repairability(criteria)

    assert result["status"] == "insufficient_data"
    assert result["repairability_score"] is None
    assert result["repairability_rating"] is None
    assert result["missing_criteria"] == ["ease_of_repair"]


def test_legacy_user_ratings_do_not_create_an_unverified_score():
    response = client.post(
        "/api/assess",
        json=assessment_request(repairability_criteria=COMPLETE_CRITERIA),
    )

    assert response.status_code == 200
    repairability = response.json()["repairability_assessment"]
    assert repairability["status"] == "insufficient_data"
    assert repairability["repairability_score"] is None
    assert repairability["criteria_scores"] == {}


def test_unknown_repairability_is_not_a_replacement_signal():
    response = client.post(
        "/api/assess",
        json=assessment_request(expected_lifespan_years=10),
    )

    assert response.status_code == 200
    result = response.json()
    assert result["repairability_assessment"]["repairability_score"] is None
    assert result["decision"]["decision"] == "professional_assessment"
    assert any(
        "No repairability score is available" in warning
        for warning in result["decision"]["warnings"]
    )


def test_default_lifespan_comes_from_appliance_knowledge_base():
    appliance = client.get("/api/appliances/ceiling_fan").json()
    response = client.post("/api/assess", json=assessment_request())

    assert response.status_code == 200
    result = response.json()
    assert result["expected_lifespan_years"] == appliance["typical_lifespan_years"]
    assert result["decision"]["remaining_life_years"] == (
        appliance["typical_lifespan_years"] - 2
    )


@pytest.mark.parametrize(
    ("expected_lifespan", "remaining_life"),
    [(5, 3), (20, 18)],
)
def test_custom_lifespan_is_used_for_remaining_life(
    expected_lifespan, remaining_life
):
    response = client.post(
        "/api/assess",
        json=assessment_request(expected_lifespan_years=expected_lifespan),
    )

    assert response.status_code == 200
    result = response.json()
    assert result["expected_lifespan_years"] == expected_lifespan
    assert result["decision"]["remaining_life_years"] == remaining_life


@pytest.mark.parametrize(
    "expected_lifespan",
    [0, -1, 100.1, True, "ten"],
)
def test_assessment_rejects_unreasonable_expected_lifespan(expected_lifespan):
    response = client.post(
        "/api/assess",
        json=assessment_request(expected_lifespan_years=expected_lifespan),
    )

    assert response.status_code == 422


def test_safety_concern_keeps_the_safety_override_active():
    response = client.post(
        "/api/assess",
        json=assessment_request(
            symptoms="Smoke is coming from the fan",
            safety_concern=True,
        ),
    )

    assert response.status_code == 200
    result = response.json()
    assert result["decision"]["status"] == "safety_override"
    assert result["repairability_assessment"]["repairability_score"] is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"appliance_age_years": -1},
        {"symptoms": "   "},
    ],
)
def test_assessment_rejects_invalid_age_and_empty_symptoms(overrides):
    response = client.post(
        "/api/assess",
        json=assessment_request(**overrides),
    )

    assert response.status_code == 422


def test_invalid_knowledge_base_lifespan_is_rejected(monkeypatch):
    appliance = main._find_appliance("ceiling_fan")
    invalid_appliance = {**appliance, "typical_lifespan_years": 0}
    monkeypatch.setattr(main, "_find_appliance", lambda _: invalid_appliance)

    response = client.post("/api/assess", json=assessment_request())

    assert response.status_code == 503
    assert "lifespan" in response.json()["detail"].lower()
