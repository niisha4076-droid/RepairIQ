"""Explainable, appliance-scoped symptom matching for RepairIQ."""

from __future__ import annotations

import json
import logging
import math
import re
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

LOGGER = logging.getLogger(__name__)
KNOWLEDGE_BASE_PATH = Path(__file__).resolve().parents[1] / "data" / "appliances.json"

# Structured matching emphasizes symptom/keyword overlap; TF-IDF adds a softer
# comparison of the full fault text. Scores are ranking signals, not probabilities.
STRUCTURED_WEIGHT = 0.65
SIMILARITY_WEIGHT = 0.35
MIN_COMBINED_SCORE = 0.14
MIN_STRUCTURED_SCORE = 0.15
MAX_RESULTS = 3

_STOP_WORDS = {
    "a", "about", "after", "again", "all", "also", "an", "and", "any", "are",
    "as", "at", "be", "been", "before", "being", "but", "by", "can", "could",
    "do", "does", "during", "for", "from", "get", "got", "has", "have", "he",
    "her", "here", "hers", "him", "his", "how", "i", "if", "in", "into", "is",
    "it", "its", "me", "my", "of", "on", "or", "our", "please", "she", "so",
    "some", "than", "that", "the", "their", "them", "then", "there", "these",
    "they", "this", "those", "through", "to", "too", "up", "us", "very", "was",
    "we", "were", "what", "when", "where", "which", "who", "why", "will", "with",
    "would", "you", "your",
}
_NEGATION_WORDS = {"no", "not", "never", "without"}
_WORD_PATTERN = re.compile(r"\b[a-z0-9]+\b")
_SAFETY_PATTERN = re.compile(
    r"\bsmoke\b|\bsparks?\b|\bsparking\b|\bflames?\b|\bon fire\b|"
    r"\bburning\s+(?:smell|odor|odour)\b|"
    r"\b(?:smell|odor|odour)\s+of\s+burning\b|"
    r"\belectric(?:al)?\s+shock\b|\bshocked\b|\belectrocut\w*\b|"
    r"\bexposed\s+(?:live\s+)?wiring\b|\bexposed\s+live\s+wire\b|"
    r"\blive\s+wiring\s+exposed\b",
    re.IGNORECASE,
)
_CONTRACTIONS = (
    (re.compile(r"\bwon't\b"), "will not"),
    (re.compile(r"\bcan't\b"), "can not"),
    (re.compile(r"\bdoesn't\b"), "does not"),
    (re.compile(r"\bdon't\b"), "do not"),
    (re.compile(r"\bisn't\b"), "is not"),
    (re.compile(r"\baren't\b"), "are not"),
    (re.compile(r"\bwasn't\b"), "was not"),
    (re.compile(r"\bweren't\b"), "were not"),
    (re.compile(r"\bdidn't\b"), "did not"),
    (re.compile(r"\bhasn't\b"), "has not"),
    (re.compile(r"\bhaven't\b"), "have not"),
    (re.compile(r"\bcouldn't\b"), "could not"),
    (re.compile(r"\bwouldn't\b"), "would not"),
    (re.compile(r"\bshouldn't\b"), "should not"),
)


def load_knowledge_base() -> Optional[Dict[str, Any]]:
    """Load appliance data; return None and log an explicit warning on data errors."""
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


def preprocess_text(text: Any) -> str:
    """Lowercase text, expand common negations, remove punctuation, and collapse spaces."""
    if not isinstance(text, str):
        return ""

    cleaned = text.lower()
    for pattern, replacement in _CONTRACTIONS:
        cleaned = pattern.sub(replacement, cleaned)
    cleaned = re.sub(r"[^\w\s]", " ", cleaned, flags=re.UNICODE)
    cleaned = cleaned.replace("_", " ")
    return re.sub(r"\s+", " ", cleaned).strip()


def _as_text_list(value: Any) -> List[str]:
    """Return string values from a knowledge-base field without assuming its shape."""
    if isinstance(value, str):
        return [value]
    if isinstance(value, list):
        return [item for item in value if isinstance(item, str)]
    return []


def _find_appliance(data: Dict[str, Any], appliance_id: str) -> Optional[Dict[str, Any]]:
    for appliance in data["appliances"]:
        if isinstance(appliance, dict) and appliance.get("id") == appliance_id:
            return appliance
    return None


def get_appliance_faults(appliance_id: Any) -> List[Dict[str, Any]]:
    """Return only faults for the selected appliance; unknown IDs return an empty list."""
    if not isinstance(appliance_id, str) or not appliance_id.strip():
        return []

    data = load_knowledge_base()
    if data is None:
        return []
    appliance = _find_appliance(data, appliance_id.strip())
    if appliance is None:
        return []
    faults = appliance.get("possible_faults")
    if not isinstance(faults, list):
        LOGGER.warning("Appliance %s has no valid possible_faults list.", appliance_id)
        return []
    return [fault for fault in faults if isinstance(fault, dict)]


def _meaningful_tokens(text: str) -> Set[str]:
    return set(_tokenize(text))


def _tokenize(text: str) -> List[str]:
    """Return normalized, non-stopword tokens while preserving term frequency."""
    return [
        _normalize_token(token)
        for token in _WORD_PATTERN.findall(preprocess_text(text))
        if token not in _STOP_WORDS
    ]


def _normalize_token(token: str) -> str:
    """Apply small, deterministic suffix normalization for common symptom inflections."""
    if len(token) > 5 and token.endswith("ing"):
        stem = token[:-3]
        if len(stem) > 2 and stem[-1] == stem[-2]:
            return stem[:-1]
        if stem.endswith("at"):
            return stem + "e"
        return stem
    if len(token) > 4 and token.endswith("ies"):
        return token[:-3] + "y"
    if len(token) > 4 and token.endswith("ed"):
        stem = token[:-2]
        if len(stem) > 2 and stem[-1] == stem[-2]:
            return stem[:-1]
        return stem
    if len(token) > 4 and token.endswith("s") and not token.endswith("ss"):
        return token[:-1]
    return token


def _fault_search_text(fault: Dict[str, Any]) -> str:
    fields: List[str] = []
    for field in ("fault_name", "description", "symptoms", "confidence_keywords"):
        fields.extend(_as_text_list(fault.get(field)))
    return preprocess_text(" ".join(fields))


def _tfidf_similarity_scores(
    fault_documents: List[str], user_text: str
) -> List[float]:
    """Fit a small TF-IDF space on this appliance's faults and score the query."""
    tokenized_documents = [_tokenize(document) for document in fault_documents]
    if not tokenized_documents:
        return []

    inverse_document_frequencies = _inverse_document_frequency(tokenized_documents)
    document_vectors = [
        _tfidf_vector(tokens, inverse_document_frequencies)
        for tokens in tokenized_documents
    ]
    query_vector = _tfidf_vector(_tokenize(user_text), inverse_document_frequencies)
    return [
        _cosine_similarity(query_vector, document_vector)
        for document_vector in document_vectors
    ]


def _inverse_document_frequency(
    tokenized_documents: List[List[str]],
) -> Dict[str, float]:
    """Calculate smoothed IDF for the appliance-scoped document collection."""
    if not tokenized_documents:
        return {}
    document_frequencies: Counter[str] = Counter()
    for tokens in tokenized_documents:
        document_frequencies.update(set(tokens))

    document_count = len(tokenized_documents)
    return {
        term: math.log((document_count + 1) / (frequency + 1)) + 1.0
        for term, frequency in document_frequencies.items()
    }


def _term_frequency(tokens: List[str]) -> Dict[str, float]:
    """Calculate normalized term frequency for one tokenized document."""
    if not tokens:
        return {}
    counts = Counter(tokens)
    token_count = len(tokens)
    return {term: count / token_count for term, count in counts.items()}


def _tfidf_vector(
    tokens: List[str], inverse_document_frequencies: Dict[str, float]
) -> Dict[str, float]:
    """Build a sparse TF-IDF vector, ignoring terms outside the fitted vocabulary."""
    frequencies = _term_frequency(tokens)
    return {
        term: frequency * inverse_document_frequencies[term]
        for term, frequency in frequencies.items()
        if term in inverse_document_frequencies
    }


def _cosine_similarity(
    vector_a: Dict[str, float], vector_b: Dict[str, float]
) -> float:
    """Return cosine similarity in [0, 1], including safe handling of zero vectors."""
    if not vector_a or not vector_b:
        return 0.0

    dot_product = sum(
        weight * vector_b.get(term, 0.0) for term, weight in vector_a.items()
    )
    norm_a = math.sqrt(sum(weight * weight for weight in vector_a.values()))
    norm_b = math.sqrt(sum(weight * weight for weight in vector_b.values()))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    similarity = dot_product / (norm_a * norm_b)
    if math.isclose(similarity, 1.0, rel_tol=1e-12, abs_tol=1e-12):
        return 1.0
    return max(0.0, min(1.0, similarity))


def _structured_score(
    user_text: str, query_tokens: Set[str], fault: Dict[str, Any]
) -> float:
    """Score query-token coverage and exact symptom/keyword phrase matches."""
    if not query_tokens:
        return 0.0

    structured_fields = [
        fault.get("fault_name", ""),
        fault.get("symptoms", []),
        fault.get("confidence_keywords", []),
    ]
    structured_text = preprocess_text(
        " ".join(
            item
            for value in structured_fields
            for item in _as_text_list(value)
        )
    )
    target_tokens = _meaningful_tokens(structured_text)
    overlap = query_tokens.intersection(target_tokens)
    coverage = len(overlap) / len(query_tokens)

    phrase_values = _as_text_list(fault.get("symptoms")) + _as_text_list(
        fault.get("confidence_keywords")
    )
    normalized_user = f" {user_text} "
    phrase_match = any(
        f" {phrase} " in normalized_user
        for value in phrase_values
        if (phrase := preprocess_text(value))
    )

    return min(1.0, 0.8 * coverage + 0.2 * float(phrase_match))


def _safety_message() -> str:
    return (
        "SAFETY ALERT: Stop using the appliance. Disconnect power only if you can "
        "do so safely without touching the appliance or exposed wiring, and contact "
        "a qualified technician. Do not attempt repairs."
    )


def _response(
    appliance_id: Any,
    user_symptom: Any,
    status: str,
    message: str,
    safety_alert: bool,
    results: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    response: Dict[str, Any] = {
        "appliance_id": appliance_id if isinstance(appliance_id, str) else "",
        "user_symptom": user_symptom if isinstance(user_symptom, str) else "",
        "status": status,
        "safety_alert": safety_alert,
        "results": results or [],
        "message": message,
    }
    if safety_alert:
        response["safety_message"] = _safety_message()
    return response


def match_faults(
    appliance_id: Any, user_symptom: Any, top_n: Any = 3
) -> Dict[str, Any]:
    """Rank likely textual fault matches from one appliance, with a safety overlay.

    The returned scores quantify text matching only. They are not probabilities
    and must not be interpreted as diagnostic certainty.
    """
    symptom_text = preprocess_text(user_symptom)
    safety_alert = bool(_SAFETY_PATTERN.search(symptom_text))
    if not isinstance(user_symptom, str):
        return _response(
            appliance_id,
            user_symptom,
            "invalid_symptom",
            "Enter the symptom as text. No diagnosis was attempted.",
            safety_alert,
        )
    if not symptom_text:
        return _response(
            appliance_id,
            user_symptom,
            "empty_symptom",
            "Enter at least one appliance symptom to search.",
            safety_alert,
        )
    if not isinstance(appliance_id, str) or not appliance_id.strip():
        return _response(
            appliance_id,
            user_symptom,
            "invalid_appliance_id",
            "Select a valid appliance before searching.",
            safety_alert,
        )
    if isinstance(top_n, bool) or not isinstance(top_n, int) or top_n <= 0:
        return _response(
            appliance_id,
            user_symptom,
            "invalid_top_n",
            "top_n must be a positive integer.",
            safety_alert,
        )

    data = load_knowledge_base()
    if data is None:
        return _response(
            appliance_id,
            user_symptom,
            "knowledge_base_unavailable",
            "The appliance knowledge base could not be loaded. Try again after it is restored.",
            safety_alert,
        )

    selected_id = appliance_id.strip()
    appliance = _find_appliance(data, selected_id)
    if appliance is None:
        return _response(
            selected_id,
            user_symptom,
            "unknown_appliance",
            "The selected appliance is not present in the knowledge base.",
            safety_alert,
        )

    raw_faults = appliance.get("possible_faults")
    if not isinstance(raw_faults, list):
        LOGGER.warning("Appliance %s has no valid possible_faults list.", selected_id)
        return _response(
            selected_id,
            user_symptom,
            "no_fault_data",
            "No fault data is available for the selected appliance.",
            safety_alert,
        )
    faults = [fault for fault in raw_faults if isinstance(fault, dict)]
    query_tokens = _meaningful_tokens(symptom_text)
    if not query_tokens or not (query_tokens - _NEGATION_WORDS):
        message = (
            _safety_message()
            if safety_alert
            else "The symptom does not contain enough descriptive information to match a fault."
        )
        return _response(
            selected_id,
            user_symptom,
            "safety_alert" if safety_alert else "no_match",
            message,
            safety_alert,
        )
    if not faults:
        return _response(
            selected_id,
            user_symptom,
            "no_fault_data",
            "No usable fault records are available for the selected appliance.",
            safety_alert,
        )

    fault_documents = [_fault_search_text(fault) for fault in faults]
    similarity_scores = _tfidf_similarity_scores(fault_documents, symptom_text)

    scored: List[Tuple[float, float, float, Dict[str, Any]]] = []
    for fault, similarity_score in zip(faults, similarity_scores):
        structured_score = _structured_score(symptom_text, query_tokens, fault)
        combined_score = (
            STRUCTURED_WEIGHT * structured_score
            + SIMILARITY_WEIGHT * float(similarity_score)
        )
        scored.append(
            (combined_score, structured_score, float(similarity_score), fault)
        )

    scored.sort(
        key=lambda item: (
            -item[0],
            -item[1],
            -item[2],
            str(item[3].get("fault_id", "")),
        )
    )
    relevant = [
        item
        for item in scored
        if item[0] >= MIN_COMBINED_SCORE and item[1] >= MIN_STRUCTURED_SCORE
    ][: min(top_n, MAX_RESULTS)]

    if not relevant:
        if safety_alert:
            status = "safety_alert"
            message = _safety_message()
        else:
            status = "no_match"
            message = (
                "No meaningful fault match was found for this symptom and appliance. "
                "Try describing specific sounds, leaks, power behavior, or other symptoms."
            )
        return _response(
            selected_id,
            user_symptom,
            status,
            message,
            safety_alert,
        )

    results: List[Dict[str, Any]] = []
    for combined_score, structured_score, similarity_score, fault in relevant:
        result = dict(fault)
        result.update(
            {
                "similarity_score": round(similarity_score, 4),
                "structured_score": round(structured_score, 4),
                "combined_score": round(combined_score, 4),
            }
        )
        results.append(result)

    message = (
        f"{_safety_message()} Possible fault matches are included for context; "
        "scores describe text similarity, not fault probabilities or confirmed diagnoses."
        if safety_alert
        else "Possible faults identified. These are preliminary text matches, not "
        "confirmed diagnoses; scores are not fault probabilities."
    )
    return _response(
        selected_id,
        user_symptom,
        "matches_found",
        message,
        safety_alert,
        results,
    )