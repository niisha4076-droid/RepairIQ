"""FastAPI application for the RepairIQ appliance assessment MVP."""

from __future__ import annotations

import logging
import math
import os
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from backend.schemas import (
    ApplianceDetails,
    ApplianceListItem,
    AssessmentRequest,
    AssessmentResponse,
    CostEstimationResponse,
    DecisionResponse,
    FaultAssessmentResponse,
    RepairabilityAssessmentResponse,
)
from backend.services.cost_estimator import (
    estimate_repair_cost,
    load_knowledge_base,
)
from backend.services.decision_engine import decide_repair_or_replace
from backend.services.fault_matcher import match_faults
from backend.services.repairability import assess_repairability


LOGGER = logging.getLogger(__name__)
PROJECT_NAME = "RepairIQ"
FAULT_MATCH_DISCLAIMER = (
    "Fault matches are preliminary text matches. Similarity scores are not "
    "validated fault probabilities or confirmed diagnoses."
)
DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


def _get_allowed_origins() -> List[str]:
    configured_origins = os.getenv("REPAIRIQ_ALLOWED_ORIGINS")
    if configured_origins is None:
        return DEFAULT_ALLOWED_ORIGINS.copy()

    origins = [origin.strip() for origin in configured_origins.split(",")]
    origins = [origin for origin in origins if origin]
    if any("*" in origin for origin in origins):
        raise ValueError("REPAIRIQ_ALLOWED_ORIGINS must not contain wildcard origins.")
    return origins


app = FastAPI(
    title="RepairIQ API",
    description=(
        "A decision-support API for household appliance fault assessment, "
        "illustrative repair-cost estimation, and repair-or-replacement guidance."
    ),
    version="0.1.0",
    openapi_url="/api/openapi.json",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def request_validation_error_handler(
    request: Request, error: RequestValidationError
) -> JSONResponse:
    """Return concise field errors without echoing request values."""
    del request
    details = [
        {
            "field": ".".join(str(part) for part in item["loc"]),
            "message": item["msg"],
        }
        for item in error.errors()
    ]
    return JSONResponse(
        status_code=422,
        content={
            "status": "validation_error",
            "message": "Request validation failed.",
            "errors": details,
        },
    )


def _appliance_records() -> List[Dict[str, Any]]:
    """Load appliance records or report knowledge-base unavailability."""
    data = load_knowledge_base()
    if data is None or not isinstance(data.get("appliances"), list):
        raise HTTPException(
            status_code=503,
            detail="The appliance knowledge base is unavailable or invalid.",
        )
    records = data["appliances"]
    if any(not isinstance(appliance, dict) for appliance in records):
        raise HTTPException(
            status_code=503,
            detail="The appliance knowledge base contains invalid records.",
        )
    return records


def _find_appliance(appliance_id: str) -> Dict[str, Any]:
    for appliance in _appliance_records():
        if isinstance(appliance, dict) and appliance.get("id") == appliance_id:
            return appliance
    raise HTTPException(status_code=404, detail="Unknown appliance ID.")


def _summary_values(appliance: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": appliance.get("id"),
        "name": appliance.get("name"),
        "category": appliance.get("category"),
        "description": appliance.get("description"),
        "typical_lifespan_years": appliance.get("typical_lifespan_years"),
        "estimated_replacement_cost": {
            "minimum": appliance.get("estimated_replacement_cost_min"),
            "maximum": appliance.get("estimated_replacement_cost_max"),
        },
    }


def _validated_lifespan(appliance: Dict[str, Any]) -> float:
    lifespan = appliance.get("typical_lifespan_years")
    if isinstance(lifespan, bool) or not isinstance(lifespan, (int, float)):
        raise HTTPException(
            status_code=503,
            detail="The selected appliance has invalid lifespan data.",
        )
    try:
        valid_lifespan = math.isfinite(lifespan) and lifespan > 0
    except OverflowError:
        valid_lifespan = False
    if not valid_lifespan:
        raise HTTPException(
            status_code=503,
            detail="The selected appliance has invalid lifespan data.",
        )
    return float(lifespan)


def _raise_service_error(result: Dict[str, Any], service_name: str) -> None:
    """Translate a service's explicit error result into an appropriate API status."""
    service_status = result.get("status")
    if service_status in {"knowledge_base_unavailable", "invalid_knowledge_base"}:
        http_status = 503
    elif service_status in {"unknown_appliance", "unknown_fault"}:
        http_status = 404
    else:
        http_status = 422

    message = result.get("message")
    if not isinstance(message, str) or not message:
        message = f"{service_name} could not complete using the supplied data."
    raise HTTPException(
        status_code=http_status,
        detail={"status": service_status, "message": message},
    )


def _service_disclaimers(
    decision: Dict[str, Any],
    cost_estimation: Dict[str, Any] | None = None,
    repairability: Dict[str, Any] | None = None,
) -> List[str]:
    disclaimers = [FAULT_MATCH_DISCLAIMER]
    if cost_estimation is not None:
        note = cost_estimation.get("data_note")
        if isinstance(note, str) and note:
            disclaimers.append(note)
    if repairability is not None:
        note = repairability.get("scoring_note")
        if isinstance(note, str) and note:
            disclaimers.append(note)
    decision_note = decision.get("decision_note")
    if isinstance(decision_note, str) and decision_note:
        disclaimers.append(decision_note)
    return disclaimers


@app.get(
    "/api/health",
    tags=["system"],
    summary="Check API health",
    description="Returns the service status and project name.",
)
def health() -> Dict[str, str]:
    return {"status": "ok", "project": PROJECT_NAME}


@app.get(
    "/api/appliances",
    response_model=List[ApplianceListItem],
    tags=["appliances"],
    summary="List supported appliances",
    description=(
        "Returns the appliance IDs, descriptions, typical lifespans, and "
        "illustrative replacement-cost ranges from the knowledge base."
    ),
)
def list_appliances() -> List[ApplianceListItem]:
    records = _appliance_records()
    try:
        return [
            ApplianceListItem.model_validate(_summary_values(appliance))
            for appliance in records
        ]
    except ValidationError as error:
        LOGGER.error("Invalid appliance summary in knowledge base: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Appliance summary data in the knowledge base is invalid.",
        ) from error


@app.get(
    "/api/appliances/{appliance_id}",
    response_model=ApplianceDetails,
    tags=["appliances"],
    summary="Get appliance details",
    description="Returns one appliance and its knowledge-base fault information.",
)
def get_appliance(appliance_id: str) -> ApplianceDetails:
    appliance = _find_appliance(appliance_id)
    values = _summary_values(appliance)
    values.update(
        {
            "cost_data_note": appliance.get("cost_data_note"),
            "common_symptoms": appliance.get("common_symptoms"),
            "possible_faults": appliance.get("possible_faults"),
        }
    )
    try:
        return ApplianceDetails.model_validate(values)
    except ValidationError as error:
        LOGGER.error("Invalid appliance details in knowledge base: %s", error)
        raise HTTPException(
            status_code=503,
            detail="The selected appliance data in the knowledge base is invalid.",
        ) from error


@app.post(
    "/api/assess",
    response_model=AssessmentResponse,
    tags=["assessment"],
    summary="Assess an appliance fault",
    description=(
        "Matches the supplied symptoms, estimates costs for the selected fault, "
        "reports whether verified repairability data is available, and returns "
        "rule-based decision support. Similarity scores are not probabilities."
    ),
)
def assess_appliance(request: AssessmentRequest) -> AssessmentResponse:
    appliance = _find_appliance(request.appliance_id)
    default_lifespan = _validated_lifespan(appliance)
    lifespan = (
        request.expected_lifespan_years
        if request.expected_lifespan_years is not None
        else default_lifespan
    )

    fault_assessment = match_faults(request.appliance_id, request.symptoms)
    match_status = fault_assessment.get("status")
    if match_status == "knowledge_base_unavailable":
        raise HTTPException(
            status_code=503,
            detail="The fault-matching service cannot access the knowledge base.",
        )
    if match_status == "unknown_appliance":
        raise HTTPException(status_code=404, detail="Unknown appliance ID.")
    if match_status not in {"matches_found", "no_match", "safety_alert"}:
        raise HTTPException(
            status_code=503,
            detail="The fault-matching service returned an unexpected response.",
        )

    results = fault_assessment.get("results")
    # No verified repairability criteria exist in the current knowledge base.
    repairability = assess_repairability({})
    repairability["message"] = (
        "Insufficient verified data is available to calculate a reliable "
        "repairability score. Unknown criteria have not been estimated."
    )

    if match_status != "matches_found" or not isinstance(results, list) or not results:
        decision = decide_repair_or_replace(
            request.appliance_id,
            fault_assessment,
            None,
            repairability,
            request.appliance_age_years,
            lifespan,
            request.appliance_condition,
            request.safety_concern,
        )
        decision_response = DecisionResponse.model_validate(decision)
        response_status = (
            "safety_override"
            if decision.get("status") == "safety_override"
            else "no_match"
        )
        try:
            validated_fault_assessment = FaultAssessmentResponse.model_validate(
                fault_assessment
            )
            validated_repairability = RepairabilityAssessmentResponse.model_validate(
                repairability
            )
        except ValidationError as error:
            LOGGER.error("Invalid fault matcher response: %s", error)
            raise HTTPException(
                status_code=503,
                detail="The fault-matching service returned invalid data.",
            ) from error
        return AssessmentResponse(
            status=response_status,
            appliance_id=request.appliance_id,
            expected_lifespan_years=lifespan,
            message=(
                "No reliable fault match was found. An automatic repair-or-replacement "
                "recommendation cannot be made; seek a qualified technician's assessment."
            ),
            fault_assessment=validated_fault_assessment,
            repairability_assessment=validated_repairability,
            decision=decision_response,
            disclaimers=_service_disclaimers(decision, repairability=repairability),
        )

    selected_fault = results[0]
    if not isinstance(selected_fault, dict):
        raise HTTPException(
            status_code=503,
            detail="The fault-matching service returned an invalid candidate.",
        )
    fault_id = selected_fault.get("fault_id")
    if not isinstance(fault_id, str) or not fault_id.strip():
        raise HTTPException(
            status_code=503,
            detail="The selected fault candidate is missing its fault ID.",
        )

    cost_estimation = estimate_repair_cost(request.appliance_id, fault_id)
    if cost_estimation.get("status") != "success":
        _raise_service_error(cost_estimation, "Cost estimation")

    if repairability.get("status") not in {"success", "insufficient_data"}:
        _raise_service_error(repairability, "Repairability assessment")

    decision = decide_repair_or_replace(
        request.appliance_id,
        fault_assessment,
        cost_estimation,
        repairability,
        request.appliance_age_years,
        lifespan,
        request.appliance_condition,
        request.safety_concern,
    )
    if decision.get("status") == "invalid_input":
        raise HTTPException(
            status_code=422,
            detail={
                "status": decision.get("status"),
                "message": decision.get("reasoning", ["Decision input is invalid."])[0],
                "field": decision.get("invalid_field"),
            },
        )

    try:
        validated_fault_assessment = FaultAssessmentResponse.model_validate(
            fault_assessment
        )
        validated_cost_estimation = CostEstimationResponse.model_validate(
            cost_estimation
        )
        validated_repairability = RepairabilityAssessmentResponse.model_validate(
            repairability
        )
        validated_decision = DecisionResponse.model_validate(decision)
    except ValidationError as error:
        LOGGER.error("A service returned invalid assessment data: %s", error)
        raise HTTPException(
            status_code=503,
            detail="An assessment service returned data in an invalid format.",
        ) from error

    return AssessmentResponse(
        status=(
            decision["status"]
            if decision.get("status") in {"safety_override", "assessment_required"}
            else "success"
        ),
        appliance_id=request.appliance_id,
        expected_lifespan_years=lifespan,
        message=fault_assessment.get("message", "Assessment completed."),
        fault_assessment=validated_fault_assessment,
        cost_estimation=validated_cost_estimation,
        repairability_assessment=validated_repairability,
        decision=validated_decision,
        disclaimers=_service_disclaimers(decision, cost_estimation, repairability),
    )