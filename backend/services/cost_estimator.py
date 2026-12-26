"""Knowledge-base-driven repair and replacement cost estimates for RepairIQ."""

from __future__ import annotations

import json
import logging
import math
from pathlib import Path
from typing import Any, Dict, Optional, Tuple, Union


LOGGER = logging.getLogger(__name__)
KNOWLEDGE_BASE_PATH = Path(__file__).resolve().parents[1] / "data" / "appliances.json"
CostNumber = Union[int, float]

_GENERIC_DATA_NOTE = (
    "Illustrative estimates only; not verified live market prices. Actual prices "
    "depend on appliance brand, model, location, spare parts, and labour."
)


def load_knowledge_base() -> Optional[Dict[str, Any]]:
    """Load appliance and cost data from the project JSON file."""
    try:
        with KNOWLEDGE_BASE_PATH.open("r", encoding="utf-8") as knowledge_file:
            data = json.load(knowledge_file)
    except FileNotFoundError:
        LOGGER.warning("RepairIQ knowledge base is missing: %s", KNOWLEDGE_BASE_PATH)
        return None
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        LOGGER.warning("Could not read RepairIQ knowledge base: %s", error)
        return None

    if not isinstance(data, dict) or not isinstance(data.get("appliances"), list):
        LOGGER.warning("RepairIQ knowledge base must contain an appliances list.")
        return None
    return data


def _error(
    status: str,
    message: str,
    appliance_id: Any = None,
    fault_id: Any = None,
) -> Dict[str, Any]:
    result: Dict[str, Any] = {
        "status": status,
        "currency": "INR",
        "message": message,
    }
    if isinstance(appliance_id, str):
        result["appliance_id"] = appliance_id.strip()
    if isinstance(fault_id, str):
        result["fault_id"] = fault_id.strip()
    return result


def _validate_ids(appliance_id: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(appliance_id, str) or not appliance_id.strip():
        return _error("invalid_input", "appliance_id must be a non-empty string.")
    return None


def _validate_fault_ids(
    appliance_id: Any, fault_id: Any
) -> Optional[Dict[str, Any]]:
    invalid_appliance = _validate_ids(appliance_id)
    if invalid_appliance is not None:
        return invalid_appliance
    if not isinstance(fault_id, str) or not fault_id.strip():
        return _error(
            "invalid_input",
            "fault_id must be a non-empty string.",
            appliance_id,
            fault_id,
        )
    return None


def _find_appliance(
    data: Dict[str, Any], appliance_id: str
) -> Optional[Dict[str, Any]]:
    for appliance in data["appliances"]:
        if isinstance(appliance, dict) and appliance.get("id") == appliance_id:
            return appliance
    return None


def _load_appliance(
    data: Dict[str, Any], appliance_id: str, fault_id: Any = None
) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]]]:
    appliance = _find_appliance(data, appliance_id)
    if appliance is None:
        return None, _error(
            "unknown_appliance",
            "The selected appliance is not present in the knowledge base.",
            appliance_id,
            fault_id,
        )
    return appliance, None


def _get_fault(
    appliance: Dict[str, Any], appliance_id: str, fault_id: str
) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]]]:
    faults = appliance.get("possible_faults")
    if not isinstance(faults, list):
        return None, _error(
            "invalid_knowledge_base",
            "The selected appliance has no valid possible_faults list.",
            appliance_id,
            fault_id,
        )
    for fault in faults:
        if isinstance(fault, dict) and fault.get("fault_id") == fault_id:
            return fault, None
    return None, _error(
        "unknown_fault",
        "The selected fault is not listed for this appliance.",
        appliance_id,
        fault_id,
    )


def _validated_cost_range(
    record: Dict[str, Any],
    minimum_field: str,
    maximum_field: str,
    label: str,
) -> Tuple[Optional[Tuple[CostNumber, CostNumber]], Optional[Tuple[str, str]]]:
    if minimum_field not in record or maximum_field not in record:
        return None, (
            "missing_cost_data",
            f"{label} minimum or maximum cost is missing from the knowledge base.",
        )

    minimum = record[minimum_field]
    maximum = record[maximum_field]
    valid_numbers = all(
        isinstance(value, (int, float)) and not isinstance(value, bool)
        for value in (minimum, maximum)
    )
    if not valid_numbers:
        return None, (
            "invalid_cost_data",
            f"{label} costs must be finite numeric values.",
        )
    try:
        finite = math.isfinite(minimum) and math.isfinite(maximum)
    except OverflowError:
        finite = False
    if not finite:
        return None, (
            "invalid_cost_data",
            f"{label} costs must be finite numeric values.",
        )
    if minimum < 0 or maximum < 0:
        return None, (
            "invalid_cost_data",
            f"{label} costs cannot be negative.",
        )
    if minimum > maximum:
        return None, (
            "invalid_cost_data",
            f"{label} minimum cost cannot exceed its maximum cost.",
        )
    return (minimum, maximum), None


def _data_note(appliance: Dict[str, Any]) -> str:
    note = appliance.get("cost_data_note")
    return note.strip() if isinstance(note, str) and note.strip() else _GENERIC_DATA_NOTE


def _load_appliance_or_error(
    appliance_id: str, fault_id: Any = None
) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]]]:
    data = load_knowledge_base()
    if data is None:
        return None, _error(
            "knowledge_base_unavailable",
            "The appliance knowledge base could not be loaded.",
            appliance_id,
            fault_id,
        )
    return _load_appliance(data, appliance_id, fault_id)


def get_fault_cost(appliance_id: Any, fault_id: Any) -> Dict[str, Any]:
    """Retrieve a validated repair range and service details for one appliance fault."""
    invalid = _validate_fault_ids(appliance_id, fault_id)
    if invalid is not None:
        return invalid

    selected_appliance_id = appliance_id.strip()
    selected_fault_id = fault_id.strip()
    appliance, error = _load_appliance_or_error(
        selected_appliance_id, selected_fault_id
    )
    if error is not None:
        return error
    if appliance is None:
        return _error(
            "invalid_knowledge_base",
            "The selected appliance could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )

    fault, error = _get_fault(appliance, selected_appliance_id, selected_fault_id)
    if error is not None:
        return error
    if fault is None:
        return _error(
            "invalid_knowledge_base",
            "The selected fault could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )

    repair_range, range_error = _validated_cost_range(
        fault, "repair_cost_min", "repair_cost_max", "Repair"
    )
    if range_error is not None:
        return _error(
            range_error[0],
            range_error[1],
            selected_appliance_id,
            selected_fault_id,
        )
    if repair_range is None:
        return _error(
            "invalid_cost_data",
            "Repair cost range could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )

    repair_time = fault.get("repair_time_estimate")
    requires_professional = fault.get("requires_professional")
    if not isinstance(repair_time, str) or not repair_time.strip():
        return _error(
            "missing_fault_data",
            "Repair time estimate is missing from the selected fault.",
            selected_appliance_id,
            selected_fault_id,
        )
    if not isinstance(requires_professional, bool):
        return _error(
            "missing_fault_data",
            "Professional-service information is missing from the selected fault.",
            selected_appliance_id,
            selected_fault_id,
        )

    minimum, maximum = repair_range
    return {
        "appliance_id": selected_appliance_id,
        "fault_id": selected_fault_id,
        "status": "success",
        "currency": "INR",
        "repair_cost": {"minimum": minimum, "maximum": maximum},
        "repair_time_estimate": repair_time,
        "requires_professional": requires_professional,
        "data_note": _data_note(appliance),
    }


def get_replacement_cost(appliance_id: Any) -> Dict[str, Any]:
    """Retrieve a validated replacement cost range for the selected appliance."""
    invalid = _validate_ids(appliance_id)
    if invalid is not None:
        return invalid

    selected_appliance_id = appliance_id.strip()
    appliance, error = _load_appliance_or_error(selected_appliance_id)
    if error is not None:
        return error
    if appliance is None:
        return _error(
            "invalid_knowledge_base",
            "The selected appliance could not be read.",
            selected_appliance_id,
        )

    replacement_range, range_error = _validated_cost_range(
        appliance,
        "estimated_replacement_cost_min",
        "estimated_replacement_cost_max",
        "Replacement",
    )
    if range_error is not None:
        return _error(
            range_error[0],
            range_error[1],
            selected_appliance_id,
        )
    if replacement_range is None:
        return _error(
            "invalid_cost_data",
            "Replacement cost range could not be read.",
            selected_appliance_id,
        )

    minimum, maximum = replacement_range
    return {
        "appliance_id": selected_appliance_id,
        "status": "success",
        "currency": "INR",
        "replacement_cost": {"minimum": minimum, "maximum": maximum},
        "data_note": _data_note(appliance),
    }


def estimate_repair_cost(appliance_id: Any, fault_id: Any) -> Dict[str, Any]:
    """Compare a fault's repair estimate with its appliance replacement range."""
    invalid = _validate_fault_ids(appliance_id, fault_id)
    if invalid is not None:
        return invalid

    selected_appliance_id = appliance_id.strip()
    selected_fault_id = fault_id.strip()
    appliance, error = _load_appliance_or_error(
        selected_appliance_id, selected_fault_id
    )
    if error is not None:
        return error
    if appliance is None:
        return _error(
            "invalid_knowledge_base",
            "The selected appliance could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )

    fault, error = _get_fault(appliance, selected_appliance_id, selected_fault_id)
    if error is not None:
        return error
    if fault is None:
        return _error(
            "invalid_knowledge_base",
            "The selected fault could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )

    repair_range, range_error = _validated_cost_range(
        fault, "repair_cost_min", "repair_cost_max", "Repair"
    )
    if range_error is not None:
        return _error(
            range_error[0],
            range_error[1],
            selected_appliance_id,
            selected_fault_id,
        )
    if repair_range is None:
        return _error(
            "invalid_cost_data",
            "Repair cost range could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )
    replacement_range, range_error = _validated_cost_range(
        appliance,
        "estimated_replacement_cost_min",
        "estimated_replacement_cost_max",
        "Replacement",
    )
    if range_error is not None:
        return _error(
            range_error[0],
            range_error[1],
            selected_appliance_id,
            selected_fault_id,
        )
    if replacement_range is None:
        return _error(
            "invalid_cost_data",
            "Replacement cost range could not be read.",
            selected_appliance_id,
            selected_fault_id,
        )

    repair_time = fault.get("repair_time_estimate")
    requires_professional = fault.get("requires_professional")
    if not isinstance(repair_time, str) or not repair_time.strip():
        return _error(
            "missing_fault_data",
            "Repair time estimate is missing from the selected fault.",
            selected_appliance_id,
            selected_fault_id,
        )
    if not isinstance(requires_professional, bool):
        return _error(
            "missing_fault_data",
            "Professional-service information is missing from the selected fault.",
            selected_appliance_id,
            selected_fault_id,
        )

    repair_minimum, repair_maximum = repair_range
    replacement_minimum, replacement_maximum = replacement_range
    savings_minimum = replacement_minimum - repair_maximum
    savings_maximum = replacement_maximum - repair_minimum
    if savings_minimum < 0:
        if savings_maximum < 0:
            savings_note = (
                "Repair may cost more than replacement across the provided ranges. "
                "Negative differences are shown as negative, not as savings."
            )
        else:
            savings_note = (
                "The ranges overlap; repair may cost more than replacement depending "
                "on the actual prices. Negative differences are not shown as positive savings."
            )
    else:
        savings_note = (
            "The conservative difference is non-negative within the provided cost ranges."
        )

    return {
        "appliance_id": selected_appliance_id,
        "fault_id": selected_fault_id,
        "status": "success",
        "currency": "INR",
        "repair_cost": {
            "minimum": repair_minimum,
            "maximum": repair_maximum,
            "average": round(repair_minimum / 2 + repair_maximum / 2, 2),
        },
        "replacement_cost": {
            "minimum": replacement_minimum,
            "maximum": replacement_maximum,
        },
        "potential_savings": {
            "minimum": savings_minimum,
            "maximum": savings_maximum,
        },
        "repair_time_estimate": repair_time,
        "requires_professional": requires_professional,
        "data_note": _data_note(appliance),
        "savings_note": savings_note,
    }