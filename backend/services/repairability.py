"""Transparent project-defined appliance repairability scoring."""

from __future__ import annotations

import math
from typing import Any, Dict, Optional


CRITERIA_WEIGHTS: Dict[str, float] = {
    "spare_part_availability": 0.25,
    "ease_of_repair": 0.20,
    "spare_part_affordability": 0.20,
    "repair_documentation": 0.15,
    "service_accessibility": 0.10,
    "long_term_support": 0.10,
}

SCORING_NOTE = (
    "Criterion weights and rating bands are project-defined assumptions for this "
    "MVP, not an official industry standard. Scores must be supplied with evidence; "
    "missing information is not treated as zero."
)

_RATING_BANDS = (
    (8.0, "Highly Repairable"),
    (6.0, "Moderately Repairable"),
    (4.0, "Difficult to Repair"),
    (0.0, "Poor Repairability"),
)


def _error(
    status: str,
    message: str,
    **details: Any,
) -> Dict[str, Any]:
    result: Dict[str, Any] = {"status": status, "message": message}
    result.update(details)
    return result


def _valid_score(value: Any) -> bool:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def calculate_repairability_score(criteria: Any) -> Dict[str, Any]:
    """Validate all six explicit criterion scores and return weighted results."""
    if not isinstance(criteria, dict):
        return _error(
            "invalid_input",
            "criteria must be a dictionary containing all six project criteria.",
        )

    unexpected = [key for key in criteria if key not in CRITERIA_WEIGHTS]
    if unexpected:
        return _error(
            "invalid_criteria",
            "Only the six defined repairability criteria are accepted.",
            unexpected_criteria=unexpected,
        )

    supplied_scores = {
        key: value
        for key, value in criteria.items()
        if key in CRITERIA_WEIGHTS and value is not None
    }
    for criterion in CRITERIA_WEIGHTS:
        if criterion not in supplied_scores:
            continue
        value = supplied_scores[criterion]
        if not _valid_score(value):
            return _error(
                "invalid_score",
                f"{criterion} must be a finite numeric score; booleans are not accepted.",
                criterion=criterion,
            )
        if value < 0 or value > 10:
            return _error(
                "score_out_of_range",
                f"{criterion} must be between 0 and 10 inclusive.",
                criterion=criterion,
            )

    missing = [key for key in CRITERIA_WEIGHTS if key not in supplied_scores]
    if missing:
        return _error(
            "insufficient_data",
            "Repairability could not be scored because one or more criteria are unknown.",
            missing_criteria=missing,
            criteria_scores=supplied_scores,
        )

    raw_contributions = {
        criterion: supplied_scores[criterion] * weight
        for criterion, weight in CRITERIA_WEIGHTS.items()
    }
    contributions = {
        criterion: round(contribution, 4)
        for criterion, contribution in raw_contributions.items()
    }
    score = round(sum(raw_contributions.values()), 2)
    return {
        "status": "success",
        "repairability_score": score,
        "criteria_scores": dict(supplied_scores),
        "weighted_contributions": contributions,
        "criteria_weights": dict(CRITERIA_WEIGHTS),
    }


def get_repairability_rating(score: Any) -> Optional[str]:
    """Return the project rating band, or None for an invalid score."""
    if not _valid_score(score) or score < 0 or score > 10:
        return None

    for lower_bound, rating in _RATING_BANDS:
        if score >= lower_bound:
            return rating
    return None


def assess_repairability(criteria: Any) -> Dict[str, Any]:
    """Return a complete assessment, or an explicit error without partial scoring."""
    calculation = calculate_repairability_score(criteria)
    result: Dict[str, Any] = {
        "status": calculation["status"],
        "repairability_score": calculation.get("repairability_score"),
        "repairability_rating": None,
        "criteria_scores": calculation.get("criteria_scores", {}),
        "weighted_contributions": calculation.get("weighted_contributions", {}),
        "criteria_weights": dict(CRITERIA_WEIGHTS),
        "scoring_note": SCORING_NOTE,
    }
    if calculation["status"] != "success":
        result["message"] = calculation["message"]
        for detail in (
            "missing_criteria",
            "unexpected_criteria",
            "criterion",
            "criteria_scores",
        ):
            if detail in calculation:
                result[detail] = calculation[detail]
        return result

    score = calculation["repairability_score"]
    result["repairability_rating"] = get_repairability_rating(score)
    return result