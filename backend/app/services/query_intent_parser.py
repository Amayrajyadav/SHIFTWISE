import re
from typing import Dict, Any, Optional
from app.schemas.query import QueryFilters


class QueryIntentParser:
    """
    Deterministic intent and entity extractor for restaurant operational memory queries.
    Never fabricates facts; identifies exact target entities and temporal/shift boundaries.
    """

    CATEGORIES = {
        "kitchen": ["kitchen", "cooking", "tandoor", "chef", "burner", "gravy", "curry"],
        "inventory": ["inventory", "stockout", "shortage", "supplies", "stock"],
        "maintenance": ["maintenance", "repairs", "plumbing", "electrical"],
        "front_of_house": ["front of house", "billing", "bill", "cashier", "dining area"],
        "staff": ["staff", "crew", "employee", "shift swap", "leave"]
    }

    KNOWN_ITEMS = [
        "deep freezer", "freezer", "refrigerator", "fridge",
        "burner", "tandoor", "stove", "chimney", "exhaust",
        "pos", "billing printer", "printer roll", "thermal roll", "card machine",
        "ac unit", "air conditioner", "ac", "mixer grinder", "water filter",
        "chicken", "paneer", "milk", "curd", "tomatoes", "onions", "biryani", "packaging", "boxes"
    ]

    # Consistent 4-shift restaurant cycle:
    # morning -> afternoon -> evening -> night -> morning
    SHIFT_SEQUENCE = ["morning", "afternoon", "evening", "night"]
    PREVIOUS_SHIFT_MAP = {
        "morning": "night",
        "afternoon": "morning",
        "evening": "afternoon",
        "night": "evening"
    }

    @classmethod
    def _normalize_shift(cls, shift: Optional[str]) -> Optional[str]:
        if not shift:
            return None
        s = shift.strip().lower()
        if "morning" in s:
            return "morning"
        if "afternoon" in s:
            return "afternoon"
        if "evening" in s:
            return "evening"
        if "night" in s or "closing" in s:
            return "night"
        return None

    @classmethod
    def parse_query(cls, query: str, current_shift: Optional[str] = None) -> Dict[str, Any]:
        text = (query or "").strip()
        lower = text.lower()

        # 1. Check for empty / vague query
        if not lower or len(lower.split()) < 2:
            prompt = "Which table number are you asking about? (e.g. Table 4)" if "table" in lower else "Could you please specify what operational issue, table, or item you'd like to ask about?"
            return {
                "intent": "AMBIGUOUS",
                "filters": QueryFilters(),
                "clarification_needed": True,
                "clarification_prompt": prompt
            }

        clarification_needed = False
        clarification_prompt = None

        # 2. Extract Shift Filter
        shift_filter: Optional[str] = None
        is_previous_shift_query = any(p in lower for p in ["previous shift", "last shift", "earlier shift", "prior shift"])

        if is_previous_shift_query:
            norm_cur = cls._normalize_shift(current_shift)
            if norm_cur and norm_cur in cls.PREVIOUS_SHIFT_MAP:
                shift_filter = cls.PREVIOUS_SHIFT_MAP[norm_cur]
            else:
                # If current-shift context is unavailable, ask for clarification rather than guessing
                clarification_needed = True
                clarification_prompt = "Which shift are you referring to as the previous shift? (morning, afternoon, evening, or night)"
        elif "this morning" in lower or "morning shift" in lower or re.search(r'\bmorning\b', lower):
            shift_filter = "morning"
        elif "this afternoon" in lower or "afternoon shift" in lower or re.search(r'\bafternoon\b', lower):
            shift_filter = "afternoon"
        elif "this evening" in lower or "evening shift" in lower or re.search(r'\bevening\b', lower):
            shift_filter = "evening"
        elif "night shift" in lower or "closing" in lower or re.search(r'\bnight\b', lower):
            shift_filter = "night"

        # 3. Extract Status Filter
        # Note: If the user asks a question like "Is X fixed?" or "Is X ready?", do NOT force status=resolved.
        # Rather, search all records to truthfully answer whether it is fixed or still pending!
        status_filter: Optional[str] = None
        is_pending_only = False
        is_status_inquiry = any(lower.startswith(q) for q in ["is ", "are ", "did ", "has ", "was "]) or "what happened" in lower

        if not is_status_inquiry:
            if any(w in lower for w in ["pending", "unresolved", "open", "still pending", "remaining", "awaiting"]):
                status_filter = "open"
                is_pending_only = True
            elif any(w in lower for w in ["resolved issues", "resolved problems", "fixed problems", "closed issues"]):
                status_filter = "resolved"

        # 4. Extract Location / Table Number
        location_filter: Optional[str] = None
        tbl_match = re.search(r'\b(?:table|tbl)\s+(?:no\.?\s*)?(\d+|[a-zA-Z]\d*)\b', lower)
        if tbl_match:
            location_filter = f"Table {tbl_match.group(1)}"
        elif "family section" in lower:
            location_filter = "Family Section"
        elif "prep area" in lower:
            location_filter = "Prep Area"
        elif "bar counter" in lower or "billing counter" in lower:
            location_filter = "Counter"

        # 5. Extract Affected Item
        item_filter: Optional[str] = None
        for item in cls.KNOWN_ITEMS:
            if re.search(r'\b' + re.escape(item) + r'\b', lower):
                item_filter = item
                break

        # 6. Extract Category (Only if not already querying a specific item or location)
        category_filter: Optional[str] = None
        for cat, keywords in cls.CATEGORIES.items():
            for kw in keywords:
                if re.search(r'\b' + re.escape(kw) + r'\b', lower):
                    category_filter = cat
                    break
            if category_filter:
                break

        # 7. Extract Reporter inquiry
        reporter_query = bool(re.search(r'\b(?:who reported|who logged|who called|reported by)\b', lower))
        reporter_filter: Optional[str] = None
        person_match = re.search(r'\b(?:did|what did|notes by)\s+([a-zA-Z]+)\b', lower)
        if person_match and person_match.group(1) not in ["you", "the", "we", "they", "this", "that"]:
            reporter_filter = person_match.group(1).title()

        # 8. Intent Classification
        if reporter_query:
            intent = "REPORTER_INQUIRY"
        elif "delivery" in lower or "arrive" in lower:
            intent = "DELIVERY_STATUS"
        elif is_status_inquiry and (item_filter or location_filter):
            intent = "STATUS_INQUIRY"
        elif item_filter:
            intent = "ITEM_STATUS"
        elif location_filter:
            intent = "LOCATION_STATUS"
        elif is_pending_only and shift_filter:
            intent = "SHIFT_PENDING_ISSUES"
        elif is_pending_only:
            intent = "PENDING_ISSUES"
        elif category_filter:
            intent = "CATEGORY_STATUS"
        elif shift_filter:
            intent = "SHIFT_ISSUES"
        else:
            intent = "GENERAL_SEARCH"

        # Ambiguity check
        if not clarification_needed:
            if "table" in lower and not location_filter:
                clarification_needed = True
                clarification_prompt = "Which table number are you asking about? (e.g. Table 4)"
            elif len(lower.split()) < 3 and not (item_filter or location_filter or category_filter or shift_filter):
                clarification_needed = True
                clarification_prompt = "Could you please provide more details on the specific item, table, or department?"

        if clarification_needed and not intent or intent == "GENERAL_SEARCH":
            intent = "AMBIGUOUS"

        filters = QueryFilters(
            category=category_filter,
            status=status_filter,
            shift_type=shift_filter,
            location=location_filter,
            affected_item=item_filter,
            reporter=reporter_filter,
            is_pending_only=is_pending_only
        )

        return {
            "intent": intent,
            "filters": filters,
            "clarification_needed": clarification_needed,
            "clarification_prompt": clarification_prompt
        }
