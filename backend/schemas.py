"""Pydantic request and response models for the RepairIQ API."""

from __future__ import annotations

import math
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator


ApplianceCondition = Literal["excellent", "good", "fair", "poor"]
FaultSeverity = Literal["low", "medium", "high", "critical"]
MAX_EXPECTED_LIFESPAN_YEARS = 100


class RepairabilityCriteria(BaseModel):
    """Legacy client-supplied scores retained for request compatibility."""

    model_config = ConfigDict(extra="forbid")

    spare_part_availability: Optional[float] = Field(default=None, ge=0, le=10)
    ease_of_repair: Optional[float] = Field(default=None, ge=0, le=10)
    spare_part_affordability: Optional[float] = Field(default=None, ge=0, le=10)
    repair_documentation: Optional[float] = Field(default=None, ge=0, le=10)
    service_accessibility: Optional[float] = Field(default=None, ge=0, le=10)
    long_term_support: Optional[float] = Field(default=None, ge=0, le=10)

    @field_validator("*", mode="before")
    @classmethod
    def validate_numeric_score(cls, value: object) -> object:
        if value is None:
            return value
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError("criterion scores must be numeric; booleans are not accepted")
        try:
            if not math.isfinite(value):
                raise ValueError("criterion scores must be finite numbers")
        except OverflowError as error:
            raise ValueError("criterion scores must be finite numbers") from error
        return value


class AssessmentRequest(BaseModel):
    """User-provided information required to request an appliance assessment."""

    model_config = ConfigDict(extra="forbid")

    appliance_id: str
    symptoms: str
    appliance_age_years: float = Field(ge=0)
    expected_lifespan_years: Optional[float] = Field(
        default=None, gt=0, le=MAX_EXPECTED_LIFESPAN_YEARS
    )
    appliance_condition: ApplianceCondition
    safety_concern: StrictBool
    repairability_criteria: RepairabilityCriteria = Field(
        default_factory=RepairabilityCriteria,
        description=(
            "Legacy compatibility input; user-supplied scores are not used to "
            "produce a repairability assessment."
        ),
    )

    @field_validator("appliance_id")
    @classmethod
    def validate_appliance_id(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("appliance_id must not be empty")
        return value

    @field_validator("symptoms")
    @classmethod
    def validate_symptoms(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("symptoms must not be empty")
        return value

    @field_validator("appliance_age_years", mode="before")
    @classmethod
    def validate_age_type(cls, value: object) -> object:
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError("appliance_age_years must be numeric")
        try:
            if not math.isfinite(value):
                raise ValueError("appliance_age_years must be finite")
        except OverflowError as error:
            raise ValueError("appliance_age_years must be finite") from error
        return value

    @field_validator("expected_lifespan_years", mode="before")
    @classmethod
    def validate_expected_lifespan_type(cls, value: object) -> object:
        if value is None:
            return value
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError("expected_lifespan_years must be numeric")
        try:
            if not math.isfinite(value):
                raise ValueError("expected_lifespan_years must be finite")
        except OverflowError as error:
            raise ValueError("expected_lifespan_years must be finite") from error
        return value


class CostRangeResponse(BaseModel):
    minimum: float
    maximum: float


class ApplianceListItem(BaseModel):
    id: str
    name: str
    category: str
    description: str
    typical_lifespan_years: float
    estimated_replacement_cost: CostRangeResponse


class KnowledgeBaseFaultResponse(BaseModel):
    fault_id: str
    fault_name: str
    description: str
    symptoms: List[str]
    severity: FaultSeverity
    repair_cost_min: float
    repair_cost_max: float
    repair_time_estimate: str
    requires_professional: bool
    safety_warning: str
    confidence_keywords: List[str]


class ApplianceDetails(ApplianceListItem):
    cost_data_note: str
    common_symptoms: List[str]
    possible_faults: List[KnowledgeBaseFaultResponse]


class FaultCandidateResponse(KnowledgeBaseFaultResponse):
    similarity_score: float
    structured_score: float
    combined_score: float


class FaultAssessmentResponse(BaseModel):
    appliance_id: str
    user_symptom: str
    status: str
    safety_alert: bool
    results: List[FaultCandidateResponse]
    message: str
    safety_message: Optional[str] = None


class RepairCostResponse(CostRangeResponse):
    average: float


class CostEstimationResponse(BaseModel):
    appliance_id: str
    fault_id: str
    status: Literal["success"]
    currency: Literal["INR"]
    repair_cost: RepairCostResponse
    replacement_cost: CostRangeResponse
    potential_savings: CostRangeResponse
    repair_time_estimate: str
    requires_professional: bool
    data_note: str
    savings_note: str


class RepairabilityAssessmentResponse(BaseModel):
    status: Literal["success", "insufficient_data"]
    repairability_score: Optional[float] = None
    repairability_rating: Optional[str] = None
    criteria_scores: dict[str, float]
    weighted_contributions: dict[str, float]
    criteria_weights: dict[str, float]
    scoring_note: str
    missing_criteria: List[str] = Field(default_factory=list)
    message: Optional[str] = None


class DecisionResponse(BaseModel):
    status: str
    appliance_id: str
    decision: Optional[Literal["repair", "replace", "professional_assessment"]]
    decision_title: str
    repair_cost_ratio: Optional[float] = None
    remaining_life_years: Optional[float] = None
    potential_savings: Optional[CostRangeResponse] = None
    reasoning: List[str]
    warnings: List[str]
    decision_note: str
    invalid_field: Optional[str] = None


class AssessmentResponse(BaseModel):
    status: str
    appliance_id: str
    expected_lifespan_years: Optional[float] = None
    message: str
    fault_assessment: FaultAssessmentResponse
    cost_estimation: Optional[CostEstimationResponse] = None
    repairability_assessment: Optional[RepairabilityAssessmentResponse] = None
    decision: DecisionResponse
    disclaimers: List[str]