import re
from typing import Dict, Any, List, Optional


class VoiceParserService:
    """
    Enhanced deterministic NLP parser for Indian restaurant operational updates.
    Extracts:
      - Operational Issue (title)
      - Category
      - Table Number / Location
      - Order / Affected Item
      - Quantity
      - Reason
      - Supplier / Responsible Person
      - Priority
      - Current Status
      - Shift Association
    Supports English (India), Hindi, and Telugu domain vocabulary.
    Never fabricates missing information; marks unknowns as None.
    Preserves 100% of the verbatim transcript.
    """

    CATEGORIES = {
        "kitchen": [
            # English
            "tandoor", "stove", "burner", "gas", "cylinder", "gravy", "curry", "paneer", 
            "chicken", "mutton", "fish", "oil", "fryer", "chimney", "exhaust", "chef", 
            "cook", "prep", "masala", "dal", "biryani", "rice", "roti", "naan", "station",
            # Hindi
            "chulha", "bartan", "kadai", "tel", "bhojan",
            # Telugu
            "poyyi", "noone", "kura", "pappu", "royyalu", "kodi"
        ],
        "inventory": [
            # English
            "stock", "shortage", "finished", "running low", "restock", "supplier", 
            "vendor", "delivery", "milk", "curd", "packaging", "box", "boxes",
            "container", "onion", "tomato", "potato", "cheese", "eggs", "flour",
            # Hindi
            "khatam", "samapt", "kam hai", "doodh", "dahi", "pyaz", "tamatar", "aloo", "packet", "dabba",
            # Telugu
            "aipoyindi", "chaladu", "takkuva", "paalu", "perugu", "ullipayalu", "tamatalu"
        ],
        "maintenance": [
            # English
            "freezer", "fridge", "refrigerator", "cooler", "ac", "air conditioner", 
            "leak", "leaking", "tap", "pipe", "plumbing", "drain", "broken", "filter", 
            "ro", "water", "light", "bulb", "switch", "fuse", "generator", "machine", "mixer",
            "mechanic", "technician", "repair", "gasket", "plug", "socket", "wire", "geyser",
            # Hindi
            "kharab", "tut gaya", "chal nahi raha", "pani tapak raha", "bijli", "motar",
            # Telugu
            "pani cheyadam ledu", "virigipoyindi", "neellu karutunnayi", "current poyindi", "fan"
        ],
        "front_of_house": [
            # English
            "pos", "billing", "bill", "printer", "paper roll", "thermal roll", "scanner", 
            "qr", "qr code", "card machine", "payment", "upi", "swiping", "table", 
            "waiter", "captain", "guest", "customer", "reservation", "sitting", "menu", "cash",
            # Hindi
            "grahak", "parcha", "kurchi",
            # Telugu
            "billu", "atithi", "order"
        ],
        "staff": [
            # English
            "leave", "shift", "late", "swap", "uniform", "apron", "attendance", 
            "helper", "cleaner", "dishwasher", "absent", "salary", "advance",
            # Hindi
            "chutti", "deri", "hazaari",
            # Telugu
            "selavu", "late ga"
        ]
    }

    PRIORITIES = {
        "urgent": [
            # English
            "urgent", "urgently", "emergency", "immediate", "immediately", "gas leak", 
            "spark", "smoke", "spoiled", "burst", "critical", "danger", "hazard", "fire",
            # Hindi
            "turant", "jaldi", "zaruri", "khatra", "aag",
            # Telugu
            "tvaraga", "urgent ga", "ippude", "pramadam"
        ],
        "high": [
            # English
            "broken", "stopped", "not working", "out of stock", "completely finished", 
            "rush", "complaint", "vip", "important", "delayed", "fail", "empty",
            # Hindi
            "kam nahi kar raha", "khatam ho gaya", "kharab ho gaya", "bheed",
            # Telugu
            "pani cheyatledu", "aipoyindi poorthiga", "mukhyam"
        ],
        "medium": [
            # English
            "running low", "low", "need more", "check", "replenish", "order", "arrange", 
            "inform", "inspect", "loose", "refill", "reminder", "adjust",
            # Hindi
            "dhyan rakhna", "kam pad raha", "mangwana", "dekh lena",
            # Telugu
            "takkuva", "chudandi", "teppinchandi"
        ],
        "low": [
            # English
            "note", "minor", "suggestion", "clean later", "tomorrow", "later", "routine",
            # Hindi
            "kal", "baad me", "dheere",
            # Telugu
            "repu", "tarvata", "nemmadiga"
        ]
    }

    ITEM_PATTERNS = [
        r"\b(?:espresso machine(?:\s+steam\s+wand)?|coffee machine(?:\s+steam\s+wand)?|steam wand)\b",
        r"\b(?:deep freezer|freezer|refrigerator|fridge)(?:\s+\d+)?(?:\s+(?:door|gasket|handle|rack))?\b",
        r"\b(?:gas\s+burner(?:\s+\d+)?|tandoor(?:\s+burner)?|burner(?:\s+\d+)?|stove|chimney|exhaust)\b",
        r"\b(?:pos(?:\s+machine)?|billing printer|thermal (?:paper )?roll|card machine|scanner)\b",
        r"\b(?:ac(?:\s+unit)?|air conditioner|water filter|ro filter|mixer grinder|geyser|generator)\b",
        r"\b(?:biryanis?|chicken biryani|veg biryani|mutton biryani)\b",
        r"\b(?:packaging (?:boxes|containers)?|biryani (?:boxes|containers)|takeaway boxes)\b",
        r"\b(?:paneer|milk|curd|chicken|gravy|tomatoes?|onions?|potatoes?|cheese|oil|gas cylinder)\b",
        r"\b(?:tamatar|pyaz|doodh|dahi|aloo|chulha|bartan|paalu|ullipayalu)\b"
    ]

    LOCATION_PATTERNS = [
        r"\b(?:table|tbl)\s+(?:no\.?\s*)?(\d+|[a-zA-Z]\d*)\b",
        r"\b(?:family section|main hall|dining area|outdoor|terrace|rooftop|bar counter|billing counter|front desk|prep area|kitchen|pantry|washing area|store room|counter)\b"
    ]

    QUANTITY_PATTERNS = [
        r"\b((?:one|two|three|four|five|\d+)\s+(?:biryanis?|plates?|orders?|portions?|boxes|containers?|packets?|units?|pieces?|pcs|rolls?|bottles?|cylinders?|bags?))\b",
        r"\b(\d+(?:\.\d+)?\s*(?:kg|kgs|kilo|kilos|litres?|liters?|ltr|boxes|containers?|packets?|units?|pieces?|pcs|rolls?|bottles?|cylinders?|bags?|left|only))\b",
        r"\b(?:only\s+)?(\d+)\s+(?:boxes|containers?|packets?|units?|pieces?|pcs|rolls?|bottles?|cylinders?)\b",
        r"\b(?:only\s+)?(\d+)\s+left\b"
    ]

    REASON_PATTERNS = [
        r"\b(?:because|due to|as|reason is|issue is|since)\b\s+([^.,;]+)",
        r"\b(?:loose|leaking(?:\s+pressure|\s+water)?|not working|stopped working|broken|low pressure|low flame|flame low|temperature rising|finished|empty|sparking|smelling)\b",
        r"\b(?:kharab ho gaya|chal nahi raha|pani tapak raha|pani cheyatledu|virigipoyindi)\b"
    ]

    PERSON_PATTERNS = [
        r"\b(?:chef\s+[a-zA-Z]+|[a-zA-Z]+\s+(?:chef|captain|manager|technician|mechanic|electrician|in-charge|lead))\b",
        r"(?:supplier|vendor)\s+([a-zA-Z\s]+?)(?=\s+(?:at|on|for|delivered|sent|\.|$))",
        r"\b(?:technician|mechanic|electrician|plumber|carpenter)\b",
        r"\b(?:manoj|vikram|rahul|amit|sunil|sanjay|rajesh|pooja|anita|ramesh|suresh)\b"
    ]

    @classmethod
    def parse_transcript(cls, raw_transcript: str, shift_type: str = "morning", logged_by: str = "Staff Member") -> Dict[str, Any]:
        transcript = (raw_transcript or "").strip()
        lower_text = transcript.lower()

        detected_keywords: List[str] = []

        # 1. Category Detection
        category_scores: Dict[str, int] = {cat: 0 for cat in cls.CATEGORIES}
        for cat, keywords in cls.CATEGORIES.items():
            for kw in keywords:
                if re.search(r'\b' + re.escape(kw) + r'\b', lower_text):
                    category_scores[cat] += 1
                    detected_keywords.append(kw)

        best_category = max(category_scores, key=category_scores.get)
        if category_scores[best_category] == 0:
            best_category = "general"

        # 2. Priority Detection
        detected_priority = "medium"
        priority_found = False
        for prio in ["urgent", "high", "medium", "low"]:
            for kw in cls.PRIORITIES[prio]:
                if re.search(r'\b' + re.escape(kw) + r'\b', lower_text):
                    detected_priority = prio
                    detected_keywords.append(kw)
                    priority_found = True
                    break
            if priority_found:
                break

        # 3. Location / Table Number
        location: Optional[str] = None
        ambiguous_location = False
        for pat in cls.LOCATION_PATTERNS:
            match = re.search(pat, lower_text)
            if match:
                matched_val = match.group(0).strip()
                # Clean up format e.g. "table 4"
                if "table" in matched_val:
                    num_match = re.search(r"\d+", matched_val)
                    if num_match:
                        location = f"Table {num_match.group(0)}"
                    else:
                        location = matched_val.title()
                else:
                    location = matched_val.title()
                break

        # Check for ambiguous location cues like "a table", "some table", "somewhere"
        if not location and re.search(r"\b(?:a table|some table|somewhere|one table)\b", lower_text):
            ambiguous_location = True

        # 4. Order / Affected Item
        affected_item: Optional[str] = None
        for pat in cls.ITEM_PATTERNS:
            match = re.search(pat, lower_text)
            if match:
                affected_item = match.group(0).title()
                break

        # 5. Quantity
        quantity: Optional[str] = None
        for pat in cls.QUANTITY_PATTERNS:
            match = re.search(pat, lower_text)
            if match:
                quantity = match.group(0).strip()
                break

        # 6. Reason
        reason: Optional[str] = None
        for pat in cls.REASON_PATTERNS:
            match = re.search(pat, lower_text)
            if match:
                reason = match.group(0).strip()
                break

        # 7. Supplier or Responsible Person
        responsible_person: Optional[str] = None
        for pat in cls.PERSON_PATTERNS:
            match = re.search(pat, lower_text)
            if match:
                responsible_person = match.group(0).title()
                break

        # 8. Title Generation (Operational Issue)
        first_sentence = re.split(r'[.!?\n]', transcript)[0].strip()
        if len(first_sentence) > 75:
            words = first_sentence.split()
            title = " ".join(words[:10]) + "..."
        elif len(first_sentence) > 5:
            title = first_sentence
        else:
            title = f"{best_category.replace('_', ' ').capitalize()} update ({detected_priority})"

        title = title[0].upper() + title[1:] if title else "Operational Note"

        # 9. Clarification / Ambiguity Check
        clarification_needed = False
        clarification_prompt = None

        if ambiguous_location:
            clarification_needed = True
            clarification_prompt = "A table or section was mentioned without an exact number. Please confirm the exact table number or area."
        elif not affected_item and best_category == "inventory" and not quantity:
            clarification_needed = True
            clarification_prompt = "Inventory shortage reported without specific item quantity. Please verify the remaining stock."
        elif len(transcript.split()) < 3 and best_category == "general":
            clarification_needed = True
            clarification_prompt = "Transcript is very brief. Please review or elaborate on the operational issue."

        return {
            "parsed_title": title,
            "category": best_category,
            "priority": detected_priority,
            "location": location,
            "affected_item": affected_item,
            "quantity": quantity,
            "reason": reason,
            "responsible_person": responsible_person,
            "status": "open",
            "shift_type": shift_type,
            "logged_by": logged_by,
            "original_transcript": transcript,
            "detected_keywords": list(set(detected_keywords)),
            "clarification_needed": clarification_needed,
            "clarification_prompt": clarification_prompt
        }
