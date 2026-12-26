"""Rule-based repair-or-replacement decision support for RepairIQ."""

from __future__ import annotations

import math
import re
from typing import Any, Dict, List, Optional, Tuple


DECISION_NOTE = (
    "This is a project-defined decision-support recommendation, not a guarantee. "
    "The 40%/60% repair-cost thresholds, repairability bands, and remaining-life "
    "guidance are project assumptions, not universal industry standards. Fault "
    "matching scores are text similarities, not diagnostic probabilities."
)

_CONDITIONS = {"excellent", "good", "fair", "poor"}
_SEVERITIES = {"low", "medium", "high", "critical"}
_REPAIR_RATIO_LIMIT = 40.0
_REPLACEMENT_RATIO_LIMIT = 60.0
_REPAIRABILITY_MINIMUM_FOR_REPAIR = 6.0
_REPAIRABILITY_POOR_MAXIMUM = 4.0
_REASONABLE_REMAINING_LIFE_FRACTION = 0.25
_LOW_REMAINING_LIFE_FRACTION = 0.10
_SAFETY_PATTERN = re.compile(
    r"\bsmoke\b|\bsparks?\b|\bsparking\b|\bburning\s+(?:smells?|odou?rs?)\b|"
    r"\b(?:smell|odou?r)\s+of\s+burning\b|\belectric(?:al)?\s+shock\b|"
    r"\bshocked\b|\belectrocut\w*\b|\bexposed\s+(?:live\s+)?wiring\b|"
    r"\bexposed\s+(?:live\s+)?wires?\b|\blive\s+wiring\s+exposed\b|"
    r"\blive\s+wires?\s+exposed\b|\bstop\s+using\b",
    re.IGNORECASE,
)
_PROFESSIONAL_HANDLING_PATTERN = re.compile(
    r"\brefrigerant\b|\buv-c\b|\bhigh[- ]voltage\b|\bmains[- ]voltage\b|"
    r"\bcapacitors?\b|\benergized\b|\bwater and electricity\b|"
    r"\bwet electrical parts\b",
    re.IGNORECASE,
)


def _is_number(value: Any) -> bool:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def _base_result(
    appliance_id: str,
    status: str,
    decision: Optional[str],
    decision_title: str,
    reasoning: List[str],
    warnings: Optional[List[str]] = None,
    repair_cost_ratio: Optional[float] = None,
    remaining_life_years: Optional[float] = None,
    potential_savings: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    return {
        "status": status,
        "appliance_id": appliance_id,
        "decision": decision,
        "decision_title": decision_title,
        "repair_cost_ratio": repair_cost_ratio,
        "remaining_life_years": remaining_life_years,
        "potential_savings": potential_savings,
        "reasoning": reasoning,
        "warnings": warnings or [],
        "decision_note": DECISION_NOTE,
    }


def _invalid_input(
    appliance_id: str, message: str, field: Optional[str] = None
) -> Dict[str, Any]:
    result = _base_result(
        appliance_id,
        "invalid_input",
        None,
        "Decision Unavailable",
        [message],
    )
    if field is not None:
        result["invalid_field"] = field
    return result


def _professional_assessment(
    appliance_id: str,
    reason: str,
    warnings: Optional[List[str]] = None,
    repair_cost_ratio: Optional[float] = None,
    remaining_life_years: Optional[float] = None,
    potential_savings: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    return _base_result(
        appliance_id,
        "assessment_required",
        "professional_assessment",
        "Professional Assessment Recommended",
        [reason],
        warnings,
        repair_cost_ratio,
        remaining_life_years,
        potential_savings,
    )


def _safety_override(
    appliance_id: str,
    reasons: List[str],
    related_warnings: Optional[List[str]] = None,
) -> Dict[str, Any]:
    safety_warning = (
        "SAFETY OVERRIDE: Stop using the appliance. Disconnect power only if it is "
        "safe to do so without touching the appliance or exposed wiring. Contact a "
        "qualified technician; do not attempt repairs."
    )
    warnings = [safety_warning]
    for warning in related_warnings or []:
        if warning and warning not in warnings:
            warnings.append(warning)
    return _base_result(
        appliance_id,
        "safety_override",
        "professional_assessment",
        "Professional Safety Assessment Required",
        ["Safety takes priority over repair and replacement economics."] + reasons,
        warnings,
    )


def _safety_signals(
    safety_concern: Any,
    fault_assessment: Any,
    cost_estimation: Any,
) -> Tuple[bool, List[str], List[str]]:
    reasons: List[str] = []
    related_warnings: List[str] = []
    triggered = safety_concern is True
    if triggered:
        reasons.append("A safety concern was explicitly reported.")

    if not isinstance(fault_assessment, dict):
        return triggered, related_warnings, reasons

    if fault_assessment.get("safety_alert") is True:
        triggered = True
        reasons.append("The fault assessment raised a safety alert.")
    if fault_assessment.get("status") == "safety_alert":
        triggered = True
        reasons.append("The fault assessment status is safety_alert.")
    reported_symptom = fault_assessment.get("user_symptom")
    if isinstance(reported_symptom, str) and _SAFETY_PATTERN.search(reported_symptom):
        triggered = True
        reasons.append("The reported symptom contains a serious safety indicator.")

    results = fault_assessment.get("results")
    if not isinstance(results, list):
        return triggered, related_warnings, reasons

    selected_fault_id = (
        cost_estimation.get("fault_id")
        if isinstance(cost_estimation, dict)
        else None
    )
    has_selected_fault_id = (
        isinstance(selected_fault_id, str) and bool(selected_fault_id.strip())
    )
    selected_result = None
    if has_selected_fault_id:
        selected_result = next(
            (
                item
                for item in results
                if isinstance(item, dict)
                and isinstance(item.get("fault_id"), str)
                and item["fault_id"].strip() == selected_fault_id.strip()
            ),
            None,
        )
    elif results and isinstance(results[0], dict):
        selected_result = results[0]

    if any(
        isinstance(item, dict)
        and isinstance(item.get("severity"), str)
        and item["severity"].strip().lower() == "critical"
        for item in results
    ):
        triggered = True
        reasons.append("A possible fault is marked critical.")

    if selected_result is not None:
        warning = selected_result.get("safety_warning")
        if isinstance(warning, str) and warning.strip():
            related_warnings.append(warning.strip())
            if _SAFETY_PATTERN.search(warning):
                triggered = True
                reasons.append(
                    "The selected fault includes an immediate-danger safety warning."
                )

    return triggered, related_warnings, reasons


def _read_cost_range(
    cost_estimation: Dict[str, Any], key: str, label: str
) -> Tuple[Optional[Tuple[float, float]], Optional[Dict[str, Any]]]:
    value = cost_estimation.get(key)
    if not isinstance(value, dict):
        return None, {
            "status": "missing_cost_data",
            "message": f"{label} cost range is missing.",
        }
    if "minimum" not in value or "maximum" not in value:
        return None, {
            "status": "missing_cost_data",
            "message": f"{label} minimum or maximum cost is missing.",
        }

    minimum = value["minimum"]
    maximum = value["maximum"]
    if not _is_number(minimum) or not _is_number(maximum):
        return None, {
            "status": "invalid_cost_data",
            "message": f"{label} costs must be finite numeric values.",
        }
    if minimum < 0 or maximum < 0:
        return None, {
            "status": "invalid_cost_data",
            "message": f"{label} costs cannot be negative.",
        }
    if minimum > maximum:
        return None, {
            "status": "invalid_cost_data",
            "message": f"{label} minimum cost cannot exceed its maximum cost.",
        }
    return (float(minimum), float(maximum)), None


def _expected_repairability_rating(score: float) -> str:
    if score >= 8.0:
        return "Highly Repairable"
    if score >= 6.0:
        return "Moderately Repairable"
    if score >= 4.0:
        return "Difficult to Repair"
    return "Poor Repairability"


def decide_repair_or_replace(
    appliance_id: Any,
    fault_assessment: Any,
    cost_estimation: Any,
    repairability_assessment: Any,
    appliance_age_years: Any,
    expected_lifespan_years: Any,
    appliance_condition: Any,
    safety_concern: Any,
) -> Dict[str, Any]:
    """Recommend repair, replacement, or professional assessment from supplied data."""
    normalized_appliance_id = (
        appliance_id.strip() if isinstance(appliance_id, str) else ""
    )

    safety_triggered, safety_warnings, safety_reasons = _safety_signals(
        safety_concern, fault_assessment, cost_estimation
    )
    if safety_triggered:
        return _safety_override(
            normalized_appliance_id, safety_reasons, safety_warnings
        )

    if not isinstance(safety_concern, bool):
        return _invalid_input(
            normalized_appliance_id,
            "safety_concern must be a boolean.",
            "safety_concern",
        )
    if not normalized_appliance_id:
        return _invalid_input(
            "",
            "appliance_id must be a non-empty string.",
            "appliance_id",
        )
    if not _is_number(appliance_age_years) or appliance_age_years < 0:
        return _invalid_input(
            normalized_appliance_id,
            "appliance_age_years must be a finite, non-negative number.",
            "appliance_age_years",
        )
    if not _is_number(expected_lifespan_years) or expected_lifespan_years <= 0:
        return _invalid_input(
            normalized_appliance_id,
            "expected_lifespan_years must be a finite number greater than zero.",
            "expected_lifespan_years",
        )
    if not isinstance(appliance_condition, str):
        return _invalid_input(
            normalized_appliance_id,
            "appliance_condition must be one of excellent, good, fair, or poor.",
            "appliance_condition",
        )
    condition = appliance_condition.strip().lower()
    if condition not in _CONDITIONS:
        return _invalid_input(
            normalized_appliance_id,
            "appliance_condition must be one of excellent, good, fair, or poor.",
            "appliance_condition",
        )

    if not isinstance(fault_assessment, dict):
        return _invalid_input(
            normalized_appliance_id,
            "fault_assessment must be a dictionary from the fault matcher.",
            "fault_assessment",
        )
    fault_status = fault_assessment.get("status")
    if not isinstance(fault_status, str):
        return _invalid_input(
            normalized_appliance_id,
            "fault_assessment is missing a valid status.",
            "fault_assessment.status",
        )
    fault_safety_flag = fault_assessment.get("safety_alert")
    if not isinstance(fault_safety_flag, bool):
        return _invalid_input(
            normalized_appliance_id,
            "fault_assessment is missing a boolean safety_alert.",
            "fault_assessment.safety_alert",
        )
    fault_appliance_id = fault_assessment.get("appliance_id")
    if not isinstance(fault_appliance_id, str) or not fault_appliance_id.strip():
        return _professional_assessment(
            normalized_appliance_id,
            "The fault assessment is missing its appliance ID.",
        )
    if fault_appliance_id.strip() != normalized_appliance_id:
        return _professional_assessment(
            normalized_appliance_id,
            "Fault assessment appliance ID conflicts with the selected appliance.",
        )
    if fault_status != "matches_found":
        return _professional_assessment(
            normalized_appliance_id,
            "The fault matcher did not provide a usable match; the fault and its costs need professional assessment.",
        )
    fault_results = fault_assessment.get("results")
    if not isinstance(fault_results, list) or not fault_results:
        return _professional_assessment(
            normalized_appliance_id,
            "The fault assessment contains no possible-fault results.",
        )

    for index, result in enumerate(fault_results):
        if not isinstance(result, dict):
            return _invalid_input(
                normalized_appliance_id,
                "Each fault-assessment result must be a dictionary.",
                f"fault_assessment.results[{index}]",
            )
        severity = result.get("severity")
        if severity is None:
            return _professional_assessment(
                normalized_appliance_id,
                "Fault severity is missing, so risk cannot be assessed reliably.",
            )
        if not isinstance(severity, str) or severity.strip().lower() not in _SEVERITIES:
            return _invalid_input(
                normalized_appliance_id,
                "Fault severity must be low, medium, high, or critical.",
                f"fault_assessment.results[{index}].severity",
            )
        fault_id_value = result.get("fault_id")
        if not isinstance(fault_id_value, str) or not fault_id_value.strip():
            return _professional_assessment(
                normalized_appliance_id,
                "A matched fault is missing its fault ID.",
            )
        if "combined_score" not in result or not _is_number(result["combined_score"]):
            return _professional_assessment(
                normalized_appliance_id,
                "Fault-match scoring information is incomplete.",
            )
        if result["combined_score"] < 0 or result["combined_score"] > 1:
            return _invalid_input(
                normalized_appliance_id,
                "Fault-match scores must be between 0 and 1.",
                f"fault_assessment.results[{index}].combined_score",
            )

    if repairability_assessment is None:
        return _professional_assessment(
            normalized_appliance_id,
            "Repairability information is missing; provide evidence-based criterion scores before deciding.",
        )
    if not isinstance(repairability_assessment, dict):
        return _invalid_input(
            normalized_appliance_id,
            "repairability_assessment must be a dictionary.",
            "repairability_assessment",
        )
    repairability_status = repairability_assessment.get("status")
    repairability_available = repairability_status == "success"
    if repairability_status not in {"success", "insufficient_data"}:
        return _professional_assessment(
            normalized_appliance_id,
            "Repairability information is incomplete or could not be calculated.",
        )
    repairability_score = repairability_assessment.get("repairability_score")
    if repairability_available and repairability_score is None:
        return _professional_assessment(
            normalized_appliance_id,
            "The repairability assessment does not contain a score.",
        )
    if not repairability_available and repairability_score is not None:
        return _professional_assessment(
            normalized_appliance_id,
            "Repairability data is marked incomplete but includes a score; verify the assessment.",
        )
    if repairability_available and (
        not _is_number(repairability_score) or not 0 <= repairability_score <= 10
    ):
        return _invalid_input(
            normalized_appliance_id,
            "repairability_score must be a finite numeric value from 0 to 10.",
            "repairability_assessment.repairability_score",
        )
    if repairability_available:
        supplied_rating = repairability_assessment.get("repairability_rating")
        if supplied_rating is not None and supplied_rating != _expected_repairability_rating(
            float(repairability_score)
        ):
            return _professional_assessment(
                normalized_appliance_id,
                "Repairability score and rating conflict; verify the assessment before deciding.",
            )

    if cost_estimation is None:
        return _professional_assessment(
            normalized_appliance_id,
            "Repair and replacement cost estimates are missing.",
        )
    if not isinstance(cost_estimation, dict):
        return _invalid_input(
            normalized_appliance_id,
            "cost_estimation must be a dictionary.",
            "cost_estimation",
        )
    if cost_estimation.get("status") != "success":
        return _professional_assessment(
            normalized_appliance_id,
            "Repair or replacement cost data is incomplete or unavailable.",
        )
    if cost_estimation.get("currency") != "INR":
        return _professional_assessment(
            normalized_appliance_id,
            "Cost currency is missing or differs from INR; comparable costs are required.",
        )
    if cost_estimation.get("appliance_id") != normalized_appliance_id:
        return _professional_assessment(
            normalized_appliance_id,
            "Cost estimation appliance ID conflicts with the selected appliance.",
        )
    cost_fault_id = cost_estimation.get("fault_id")
    if not isinstance(cost_fault_id, str) or not cost_fault_id.strip():
        return _professional_assessment(
            normalized_appliance_id,
            "Cost estimation is missing its fault ID.",
        )
    matching_fault = next(
        (
            result
            for result in fault_results
            if result["fault_id"] == cost_fault_id
        ),
        None,
    )
    if matching_fault is None:
        return _professional_assessment(
            normalized_appliance_id,
            "The cost estimate fault does not match any fault in the assessment.",
        )

    repair_range, range_error = _read_cost_range(
        cost_estimation, "repair_cost", "Repair"
    )
    if range_error is not None:
        if range_error["status"] == "missing_cost_data":
            return _professional_assessment(
                normalized_appliance_id, range_error["message"]
            )
        return _invalid_input(
            normalized_appliance_id,
            range_error["message"],
            "cost_estimation.repair_cost",
        )
    replacement_range, range_error = _read_cost_range(
        cost_estimation, "replacement_cost", "Replacement"
    )
    if range_error is not None:
        if range_error["status"] == "missing_cost_data":
            return _professional_assessment(
                normalized_appliance_id, range_error["message"]
            )
        return _invalid_input(
            normalized_appliance_id,
            range_error["message"],
            "cost_estimation.replacement_cost",
        )
    if repair_range is None or replacement_range is None:
        return _professional_assessment(
            normalized_appliance_id,
            "A cost range could not be read; professional assessment is required.",
        )
    repair_minimum, repair_maximum = repair_range
    replacement_minimum, replacement_maximum = replacement_range
    if replacement_minimum <= 0:
        return _professional_assessment(
            normalized_appliance_id,
            "The minimum replacement cost must be greater than zero to calculate the repair-cost ratio.",
        )
    ratio_value = repair_maximum / replacement_minimum * 100
    if not math.isfinite(ratio_value):
        return _invalid_input(
            normalized_appliance_id,
            "The repair-cost ratio is not finite for the supplied cost ranges.",
            "cost_estimation",
        )
    repair_cost_ratio = round(ratio_value, 2)
    savings_minimum = replacement_minimum - repair_maximum
    savings_maximum = replacement_maximum - repair_minimum
    potential_savings = {
        "minimum": round(savings_minimum, 2),
        "maximum": round(savings_maximum, 2),
    }
    repair_cost_data = cost_estimation["repair_cost"]
    if "average" in repair_cost_data:
        supplied_average = repair_cost_data["average"]
        expected_average = repair_minimum / 2 + repair_maximum / 2
        if not _is_number(supplied_average):
            return _professional_assessment(
                normalized_appliance_id,
                "The supplied average repair cost is invalid.",
                repair_cost_ratio=repair_cost_ratio,
                potential_savings=potential_savings,
            )
        if not math.isclose(supplied_average, expected_average, abs_tol=0.01):
            return _professional_assessment(
                normalized_appliance_id,
                "Average repair cost conflicts with the minimum and maximum repair costs.",
                repair_cost_ratio=repair_cost_ratio,
                potential_savings=potential_savings,
            )

    provided_savings = cost_estimation.get("potential_savings")
    if provided_savings is not None:
        if not isinstance(provided_savings, dict) or not all(
            _is_number(provided_savings.get(key))
            for key in ("minimum", "maximum")
        ):
            return _professional_assessment(
                normalized_appliance_id,
                "Provided potential-savings data is incomplete or invalid.",
                repair_cost_ratio=repair_cost_ratio,
                potential_savings=potential_savings,
            )
        if not (
            math.isclose(provided_savings["minimum"], savings_minimum, abs_tol=0.01)
            and math.isclose(provided_savings["maximum"], savings_maximum, abs_tol=0.01)
        ):
            return _professional_assessment(
                normalized_appliance_id,
                "Provided potential savings conflict with the cost ranges; verify the estimates.",
                repair_cost_ratio=repair_cost_ratio,
                potential_savings=potential_savings,
            )

    requires_professional = cost_estimation.get("requires_professional")
    if not isinstance(requires_professional, bool):
        return _professional_assessment(
            normalized_appliance_id,
            "The cost assessment is missing valid professional-service information.",
            repair_cost_ratio=repair_cost_ratio,
            potential_savings=potential_savings,
        )

    age = float(appliance_age_years)
    expected_life = float(expected_lifespan_years)
    remaining_life = max(0.0, expected_life - age)
    remaining_life_fraction = remaining_life / expected_life
    remaining_life_output = round(remaining_life, 2)
    severity = matching_fault["severity"].strip().lower()

    all_reasoning: List[str] = []
    warnings: List[str] = []
    data_note = cost_estimation.get("data_note")
    if isinstance(data_note, str) and data_note.strip():
        warnings.append(data_note.strip())
    safety_warning = matching_fault.get("safety_warning")
    if isinstance(safety_warning, str) and safety_warning.strip():
        warnings.append(safety_warning.strip())
        if _PROFESSIONAL_HANDLING_PATTERN.search(safety_warning):
            warnings.append(
                "This component-related hazard requires qualified professional handling; do not attempt the repair yourself."
            )
    if requires_professional:
        warnings.append("Repair work should be performed by a qualified professional.")
    if severity == "high":
        warnings.append(
            "The fault is high severity; have a qualified technician assess the repair."
        )
    if savings_minimum < 0:
        if savings_maximum < 0:
            warnings.append(
                "Repair may cost more than replacement across the provided ranges; negative differences are not savings."
            )
        else:
            warnings.append(
                "The cost ranges overlap; repair may cost more than replacement, so negative differences are not savings."
            )

    if severity == "critical":
        return _safety_override(
            normalized_appliance_id,
            ["The selected fault is marked critical and requires urgent professional assessment."],
            warnings,
        )

    if ratio_value < _REPAIR_RATIO_LIMIT:
        all_reasoning.append(
            "The conservative repair-cost ratio is below the project-defined 40% threshold."
        )
    elif ratio_value <= _REPLACEMENT_RATIO_LIMIT:
        all_reasoning.append(
            "The conservative repair-cost ratio is within the project-defined 40%-60% assessment band."
        )
    else:
        all_reasoning.append(
            "The conservative repair-cost ratio is above the project-defined 60% threshold."
        )

    repairability_high = (
        repairability_available
        and repairability_score >= _REPAIRABILITY_MINIMUM_FOR_REPAIR
    )
    repairability_poor = (
        repairability_available
        and repairability_score < _REPAIRABILITY_POOR_MAXIMUM
    )
    reasonable_life = (
        remaining_life_fraction >= _REASONABLE_REMAINING_LIFE_FRACTION
    )
    little_life = remaining_life_fraction <= _LOW_REMAINING_LIFE_FRACTION
    condition_supports_use = condition in {"excellent", "good"}

    if not repairability_available:
        all_reasoning.append(
            "Repairability could not be scored because some criteria are unknown; this factor was not used in the decision."
        )
        warnings.append(
            "The repairability score is unavailable. The recommendation uses the available fault, cost, lifespan, and condition information only."
        )
    elif repairability_high:
        all_reasoning.append("The repairability score supports a practical repair.")
    elif repairability_poor:
        all_reasoning.append("The repairability score is in the poor-repairability range.")
    else:
        all_reasoning.append(
            "The repairability score does not clearly support repair or replacement."
        )

    if reasonable_life:
        all_reasoning.append(
            "The appliance has at least 25% of its expected lifespan remaining."
        )
    elif little_life:
        all_reasoning.append(
            "The appliance has 10% or less of its expected lifespan remaining."
        )
    else:
        all_reasoning.append(
            "Remaining lifespan is limited enough to make the decision uncertain."
        )

    if condition_supports_use:
        all_reasoning.append(
            f"The {condition} appliance condition supports continued use."
        )
    elif condition == "poor":
        all_reasoning.append(
            "Poor appliance condition is evidence in favor of replacement."
        )
    else:
        all_reasoning.append(
            "Fair appliance condition makes continued use uncertain."
        )

    if severity == "high":
        all_reasoning.append(
            "High fault severity warrants professional review before work proceeds."
        )

    if _REPAIR_RATIO_LIMIT <= ratio_value <= _REPLACEMENT_RATIO_LIMIT:
        return _professional_assessment(
            normalized_appliance_id,
            "The repair-cost ratio is between 40% and 60%; further assessment is required.",
            warnings,
            repair_cost_ratio,
            remaining_life_output,
            potential_savings,
        )

    if condition == "fair":
        return _professional_assessment(
            normalized_appliance_id,
            "Fair appliance condition makes the repair-or-replacement choice uncertain.",
            warnings,
            repair_cost_ratio,
            remaining_life_output,
            potential_savings,
        )
    if (
        _LOW_REMAINING_LIFE_FRACTION
        < remaining_life_fraction
        < _REASONABLE_REMAINING_LIFE_FRACTION
    ):
        return _professional_assessment(
            normalized_appliance_id,
            "Remaining lifespan is in the uncertain range; obtain a professional assessment.",
            warnings,
            repair_cost_ratio,
            remaining_life_output,
            potential_savings,
        )

    replacement_signals: List[str] = []
    if ratio_value > _REPLACEMENT_RATIO_LIMIT:
        replacement_signals.append("repair-cost ratio above 60%")
    if repairability_available and repairability_poor:
        replacement_signals.append("poor repairability score")
    if little_life:
        replacement_signals.append("10% or less expected lifespan remaining")
    if condition == "poor":
        replacement_signals.append("poor appliance condition")

    if len(replacement_signals) >= 2:
        all_reasoning.append(
            "Combined replacement evidence: " + ", ".join(replacement_signals) + "."
        )
        return _base_result(
            normalized_appliance_id,
            "success",
            "replace",
            "Replacement Recommended",
            all_reasoning,
            warnings,
            repair_cost_ratio,
            remaining_life_output,
            potential_savings,
        )

    repair_supported = (
        ratio_value < _REPAIR_RATIO_LIMIT
        and repairability_high
        and reasonable_life
        and condition_supports_use
        and severity in {"low", "medium"}
    )
    if repair_supported:
        all_reasoning.append(
            "Cost, repairability, remaining lifespan, condition, and fault severity jointly support repair."
        )
        return _base_result(
            normalized_appliance_id,
            "success",
            "repair",
            "Repair Recommended",
            all_reasoning,
            warnings,
            repair_cost_ratio,
            remaining_life_output,
            potential_savings,
        )

    return _professional_assessment(
        normalized_appliance_id,
        "The evidence does not jointly support a confident repair or replacement recommendation.",
        warnings,
        repair_cost_ratio,
        remaining_life_output,
        potential_savings,
    )