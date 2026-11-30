import re
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional, List, Dict, Any
from app.models.operational_entry import OperationalEntry
from app.schemas.entry import OperationalEntryResponse
from app.schemas.handover import (
    ShiftBriefingResponse,
    ShiftBriefingCategorized,
    ShiftBriefingRequest
)
from app.services.query_intent_parser import QueryIntentParser


class BriefingService:
    """
    Intelligent Shift Handover Briefing Engine (Milestone 4).
    Synthesizes actionable, voice-accessible handover briefings from verified SQLite memory records.
    Strictly read-only: performs ZERO database writes, status mutations, or synthetic hallucinations.
    """

    EQUIPMENT_KEYWORDS = {
        "freezer", "fridge", "refrigerator", "burner", "stove", "tandoor",
        "chimney", "exhaust", "mixer", "grinder", "ac", "gasket", "leak",
        "oven", "temperature", "appliance", "plumbing", "filter", "water filter"
    }

    SUPPLIER_KEYWORDS = {
        "delivery", "supplier", "vendor", "packaging", "boxes", "stockout",
        "shortage", "supplies", "stock", "poultry", "dairy"
    }

    ORDER_KEYWORDS = {
        "order", "delayed", "cooking", "biryani", "food", "dish", "curry", "plates", "serve"
    }

    FOH_KEYWORDS = {
        "pos", "printer", "bill", "billing", "cashier", "card machine",
        "customer", "guest", "family section", "counter", "dining area"
    }

    PRIORITY_ORDER = {"urgent": 0, "high": 1, "medium": 2, "low": 3}

    @classmethod
    def generate_briefing(cls, db: Session, incoming_shift: Optional[str] = None) -> ShiftBriefingResponse:
        # 1. Normalize and resolve shift context using consistent 4-shift cycle
        norm_incoming = QueryIntentParser._normalize_shift(incoming_shift)

        if not norm_incoming or norm_incoming not in QueryIntentParser.PREVIOUS_SHIFT_MAP:
            return ShiftBriefingResponse(
                incoming_shift=incoming_shift or "unknown",
                previous_shift="unknown",
                total_unresolved_count=0,
                high_priority_count=0,
                spoken_summary="Please select an incoming shift (morning, afternoon, evening, or night) to generate an accurate operational handover briefing.",
                categorized_items=ShiftBriefingCategorized(),
                all_unresolved=[],
                clarification_needed=True,
                clarification_prompt="Which incoming shift are you preparing for? (morning, afternoon, evening, or night)"
            )

        previous_shift = QueryIntentParser.PREVIOUS_SHIFT_MAP[norm_incoming]

        # 2. Retrieve open / pending records from SQLite (Strictly Read-Only)
        all_open_records = db.query(OperationalEntry).filter(
            OperationalEntry.status.in_(["open", "in_progress"])
        ).all()

        # Sort by priority rank then creation time descending
        all_open_records.sort(
            key=lambda r: (cls.PRIORITY_ORDER.get((r.priority or "medium").lower(), 2), -(r.created_at.timestamp() if r.created_at else 0))
        )

        # 3. Retrieve recently resolved records for shift handover context (up to 5)
        recently_resolved_records = db.query(OperationalEntry).filter(
            OperationalEntry.status == "resolved"
        ).order_by(desc(OperationalEntry.resolved_at), desc(OperationalEntry.created_at)).limit(5).all()

        # 4. Categorize records deterministically (mutually exclusive: each record belongs to exactly one category)
        pending_orders: List[OperationalEntry] = []
        kitchen_equipment: List[OperationalEntry] = []
        supplier_delivery: List[OperationalEntry] = []
        customer_foh: List[OperationalEntry] = []
        carried_forward: List[OperationalEntry] = []

        for record in all_open_records:
            title_lower = (record.title or "").lower()
            transcript_lower = (record.transcript or "").lower()
            combined_text = f"{title_lower} {transcript_lower}"
            rec_cat = (record.category or "general").lower()
            rec_loc = (record.location or "").lower()

            # Check if carried forward from earlier shifts (prior to immediate previous shift)
            rec_shift = (record.shift_type or "").lower()
            if rec_shift and rec_shift != previous_shift:
                carried_forward.append(record)

            # Mutually exclusive primary category assignment
            has_supplier_kw = any(re.search(r'\b' + re.escape(kw) + r'\b', combined_text) for kw in cls.SUPPLIER_KEYWORDS)
            has_equip_kw = any(re.search(r'\b' + re.escape(kw) + r'\b', combined_text) for kw in cls.EQUIPMENT_KEYWORDS)
            has_order_kw = any(re.search(r'\b' + re.escape(kw) + r'\b', combined_text) for kw in ["order", "delayed", "cooking", "plate", "serve", "food", "biryani"])
            has_foh_kw = any(re.search(r'\b' + re.escape(kw) + r'\b', combined_text) for kw in cls.FOH_KEYWORDS)

            is_supplier = (
                rec_cat == "inventory" or
                (
                    rec_cat not in ["maintenance"] and
                    (
                        has_supplier_kw or
                        "vendor" in combined_text or "shipment" in combined_text or "stockout" in combined_text
                    )
                )
            )
            is_equip = (
                rec_cat == "maintenance" or
                (rec_cat == "kitchen" and has_equip_kw)
            )
            is_order = (
                rec_cat in ["kitchen", "front_of_house", "general"] and
                (has_order_kw or "table" in rec_loc) and
                "packaging" not in combined_text and "stockout" not in combined_text
            )
            is_foh = (
                rec_cat == "front_of_house" or
                has_foh_kw or
                "family section" in rec_loc or "counter" in rec_loc
            )

            if is_equip:
                kitchen_equipment.append(record)
            elif is_order:
                pending_orders.append(record)
            elif is_supplier:
                supplier_delivery.append(record)
            elif is_foh:
                customer_foh.append(record)
            elif rec_cat == "kitchen":
                kitchen_equipment.append(record)
            else:
                customer_foh.append(record)

        # High priority count
        urgent_count = sum(1 for r in all_open_records if (r.priority or "").lower() in ["urgent", "high"])

        # 5. Synthesize natural-language spoken summary for browser SpeechSynthesis
        spoken_summary = cls._synthesize_spoken_briefing(
            incoming_shift=norm_incoming,
            previous_shift=previous_shift,
            all_records=all_open_records,
            urgent_count=urgent_count,
            orders=pending_orders,
            equipment=kitchen_equipment,
            supplies=supplier_delivery,
            foh=customer_foh
        )

        # 6. Format Pydantic models
        return ShiftBriefingResponse(
            incoming_shift=norm_incoming,
            previous_shift=previous_shift,
            total_unresolved_count=len(all_open_records),
            high_priority_count=urgent_count,
            spoken_summary=spoken_summary,
            categorized_items=ShiftBriefingCategorized(
                pending_orders=[OperationalEntryResponse.model_validate(r) for r in pending_orders],
                kitchen_equipment=[OperationalEntryResponse.model_validate(r) for r in kitchen_equipment],
                supplier_delivery=[OperationalEntryResponse.model_validate(r) for r in supplier_delivery],
                customer_front_of_house=[OperationalEntryResponse.model_validate(r) for r in customer_foh],
                carried_forward=[OperationalEntryResponse.model_validate(r) for r in carried_forward],
                recently_resolved=[OperationalEntryResponse.model_validate(r) for r in recently_resolved_records]
            ),
            all_unresolved=[OperationalEntryResponse.model_validate(r) for r in all_open_records],
            clarification_needed=False,
            clarification_prompt=None
        )

    @classmethod
    def _synthesize_spoken_briefing(
        cls,
        incoming_shift: str,
        previous_shift: str,
        all_records: List[OperationalEntry],
        urgent_count: int,
        orders: List[OperationalEntry],
        equipment: List[OperationalEntry],
        supplies: List[OperationalEntry],
        foh: List[OperationalEntry]
    ) -> str:
        if not all_records:
            return (
                f"Welcome to the {incoming_shift} shift. Operational memory confirms all station areas are completely clear. "
                f"There are zero unresolved operational issues carried over from the {previous_shift} shift. Have a productive shift."
            )

        parts = [
            f"Handover briefing for the incoming {incoming_shift} shift. "
            f"There are {len(all_records)} unresolved operational records carried forward from earlier operations."
        ]

        if urgent_count > 0:
            parts.append(f"Attention required on {urgent_count} high-priority issues.")

        urgent_records = [r for r in all_records if (r.priority or "").lower() == "urgent"]
        mentioned_ids = set()
        if urgent_records:
            urgent_titles = "; ".join(f"'{r.title}'" for r in urgent_records)
            parts.append(f"Urgent alerts: {urgent_titles}.")
            mentioned_ids.update(r.id for r in urgent_records)

        highlights = []
        unmentioned_orders = [r for r in orders if r.id not in mentioned_ids]
        if unmentioned_orders:
            top_order = unmentioned_orders[0]
            order_summary = f"{len(orders)} pending order item" + ("s" if len(orders) > 1 else "")
            loc_str = f" at {top_order.location}" if top_order.location else ""
            highlights.append(f"{order_summary}, notably '{top_order.title}'{loc_str}")
            mentioned_ids.add(top_order.id)

        unmentioned_eq = [r for r in equipment if r.id not in mentioned_ids]
        if unmentioned_eq:
            top_eq = unmentioned_eq[0]
            reason_str = f" due to {top_eq.reason}" if top_eq.reason else ""
            highlights.append(f"equipment alert on '{top_eq.title}'{reason_str}")
            mentioned_ids.add(top_eq.id)

        unmentioned_sup = [r for r in supplies if r.id not in mentioned_ids]
        if unmentioned_sup:
            top_sup = unmentioned_sup[0]
            highlights.append(f"inventory shortage on '{top_sup.title}'")
            mentioned_ids.add(top_sup.id)

        unmentioned_foh = [r for r in foh if r.id not in mentioned_ids]
        if unmentioned_foh and not unmentioned_orders:
            top_foh = unmentioned_foh[0]
            highlights.append(f"front of house flag '{top_foh.title}'")
            mentioned_ids.add(top_foh.id)

        if highlights:
            parts.append("Key updates: " + "; ".join(highlights) + ".")

        parts.append("Please verify open records and coordinate with your team.")
        return " ".join(parts)
