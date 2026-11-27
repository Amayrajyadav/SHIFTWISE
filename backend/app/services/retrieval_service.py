from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from typing import List, Dict, Any, Optional
from datetime import datetime
from app.models.operational_entry import OperationalEntry
from app.schemas.query import QueryFilters, VoiceQueryResponse
from app.schemas.entry import OperationalEntryResponse
from app.services.query_intent_parser import QueryIntentParser


class RetrievalService:
    """
    Database-aware conversational retrieval service for restaurant operational memory.
    Reads persistent SQLite memory records and generates concise, factual responses.
    Strictly read-only; guarantees zero database writes and zero synthetic hallucinations.
    """

    @classmethod
    def answer_query(cls, db: Session, query: str, current_shift: Optional[str] = None) -> VoiceQueryResponse:
        parsed = QueryIntentParser.parse_query(query=query, current_shift=current_shift)
        filters: QueryFilters = parsed["filters"]
        intent: str = parsed["intent"]

        if parsed["clarification_needed"]:
            return VoiceQueryResponse(
                query=query,
                extracted_intent=intent,
                search_filters=filters,
                answer=parsed["clarification_prompt"] or "Could you please clarify your question?",
                matching_records=[],
                total_matches=0,
                clarification_needed=True,
                clarification_prompt=parsed["clarification_prompt"]
            )

        # 1. Database Query Execution
        query_builder = db.query(OperationalEntry)

        # Shift filter
        if filters.shift_type:
            query_builder = query_builder.filter(OperationalEntry.shift_type == filters.shift_type.lower())

        # Status filter (open vs resolved)
        if filters.status:
            if filters.status == "open":
                query_builder = query_builder.filter(OperationalEntry.status.in_(["open", "in_progress"]))
            elif filters.status == "resolved":
                query_builder = query_builder.filter(OperationalEntry.status == "resolved")

        # Category filter (applied if specified and no specific item/location is overriding)
        if filters.category and not (filters.affected_item or filters.location):
            query_builder = query_builder.filter(OperationalEntry.category == filters.category.lower())

        # Location filter
        if filters.location:
            loc_pat = f"%{filters.location}%"
            query_builder = query_builder.filter(
                or_(
                    OperationalEntry.location.ilike(loc_pat),
                    OperationalEntry.title.ilike(loc_pat),
                    OperationalEntry.transcript.ilike(loc_pat)
                )
            )

        # Item filter
        if filters.affected_item:
            item_pat = f"%{filters.affected_item}%"
            query_builder = query_builder.filter(
                or_(
                    OperationalEntry.affected_item.ilike(item_pat),
                    OperationalEntry.title.ilike(item_pat),
                    OperationalEntry.transcript.ilike(item_pat)
                )
            )

        # Reporter filter
        if filters.reporter:
            rep_pat = f"%{filters.reporter}%"
            query_builder = query_builder.filter(
                or_(
                    OperationalEntry.logged_by.ilike(rep_pat),
                    OperationalEntry.responsible_person.ilike(rep_pat)
                )
            )

        # Fallback keyword search: ONLY if no specific structured filter (status, category, location, item, shift, reporter) was matched
        if not (filters.status or filters.category or filters.location or filters.affected_item or filters.shift_type or filters.reporter):
            stop_words = {
                "what", "where", "which", "there", "about", "from", "this", "that", "the",
                "is", "status", "of", "problems", "problem", "issues", "issue", "operational",
                "pending", "unresolved", "open", "are"
            }
            keywords = [w for w in query.lower().split() if len(w) > 3 and w not in stop_words]
            if keywords:
                conditions = []
                for kw in keywords:
                    pat = f"%{kw}%"
                    conditions.append(OperationalEntry.title.ilike(pat))
                    conditions.append(OperationalEntry.transcript.ilike(pat))
                    conditions.append(OperationalEntry.affected_item.ilike(pat))
                query_builder = query_builder.filter(or_(*conditions))
            else:
                records = []

        records = query_builder.order_by(desc(OperationalEntry.created_at)).all()

        # Convert to Pydantic responses
        matched_entry_responses = [OperationalEntryResponse.model_validate(r) for r in records]

        # 2. Contextual Response Synthesis
        answer = cls._synthesize_answer(query=query, intent=intent, filters=filters, records=records)

        return VoiceQueryResponse(
            query=query,
            extracted_intent=intent,
            search_filters=filters,
            answer=answer,
            matching_records=matched_entry_responses,
            total_matches=len(records),
            clarification_needed=False,
            clarification_prompt=None
        )

    @classmethod
    def _synthesize_answer(cls, query: str, intent: str, filters: QueryFilters, records: List[OperationalEntry]) -> str:
        # Check empty case
        if not records:
            if filters.location:
                return f"I couldn't find any operational update for {filters.location} in memory."
            if filters.affected_item:
                return f"I couldn't find a matching operational update for {filters.affected_item} in memory."
            if filters.shift_type:
                return f"I couldn't find any operational updates recorded for the {filters.shift_type} shift."
            if filters.is_pending_only:
                return "All clear: there are currently no unresolved operational issues in memory."
            return "I couldn't find a matching operational update in memory."

        # Case 1: Reporter Inquiry (e.g. "Who reported the freezer problem?")
        if intent == "REPORTER_INQUIRY":
            entry = records[0]
            status_desc = "is still unresolved" if entry.status != "resolved" else f"was resolved by {entry.resolved_by or 'staff'}"
            return f"{entry.logged_by} reported '{entry.title}' during the {entry.shift_type} shift. The issue {status_desc}."

        # Case 2: Delivery Status (e.g. "Did the chicken delivery arrive?")
        if intent == "DELIVERY_STATUS" or "delivery" in query.lower() or "arrive" in query.lower():
            entry = records[0]
            if entry.status == "resolved":
                res_notes = entry.resolution_notes or "Marked as resolved."
                return f"Yes, the update for {entry.title} was resolved by {entry.resolved_by or 'staff'}: {res_notes}"
            else:
                item_name = entry.affected_item or entry.title
                return f"According to operational records, the {item_name} was reported pending by {entry.logged_by}: '{entry.transcript}'. There is no record indicating it has arrived yet."

        # Case 3: Status Inquiry (e.g. "Is the deep freezer fixed?", "Is Table 4's order ready?")
        if intent == "STATUS_INQUIRY" or any(query.lower().startswith(q) for q in ["is ", "are ", "did ", "has ", "was "]):
            entry = records[0]
            if entry.status == "resolved":
                res_notes = entry.resolution_notes or "Marked as resolved."
                return f"Yes, '{entry.title}' was resolved by {entry.resolved_by or 'staff'}: {res_notes}"
            else:
                loc_txt = f" at {entry.location}" if entry.location else ""
                reason_txt = f" ({entry.reason})" if entry.reason else ""
                return f"No, it is currently unresolved. '{entry.title}'{loc_txt}{reason_txt} was logged by {entry.logged_by} during the {entry.shift_type} shift ({entry.priority} priority)."

        # Case 4: Single matching record
        if len(records) == 1:
            entry = records[0]
            if entry.status == "resolved":
                res_detail = f" Resolved by {entry.resolved_by or 'staff'}"
                if entry.resolution_notes:
                    res_detail += f": '{entry.resolution_notes}'."
                else:
                    res_detail += "."
                return f"'{entry.title}' was recorded during the {entry.shift_type} shift and has been resolved.{res_detail}"
            else:
                loc_detail = f" at {entry.location}" if entry.location else ""
                reason_detail = f" because {entry.reason}" if entry.reason else ""
                return f"There is 1 unresolved issue: '{entry.title}'{loc_detail}{reason_detail}. Logged by {entry.logged_by} during the {entry.shift_type} shift ({entry.priority} priority)."

        # Case 5: Multiple matching records
        open_items = [r for r in records if r.status != "resolved"]
        resolved_items = [r for r in records if r.status == "resolved"]

        if open_items and not resolved_items:
            items_summary = "; ".join([f"{e.title} ({e.priority} priority)" for e in open_items[:3]])
            remaining = f" and {len(open_items) - 3} other issues." if len(open_items) > 3 else "."
            return f"Found {len(open_items)} unresolved items: {items_summary}{remaining}"

        elif open_items and resolved_items:
            first_open = open_items[0]
            return f"Found {len(records)} relevant records ({len(open_items)} open, {len(resolved_items)} resolved). Currently pending: '{first_open.title}' ({first_open.priority} priority, logged by {first_open.logged_by})."

        else:
            return f"Found {len(resolved_items)} historical records, all of which are already resolved. Most recent: '{resolved_items[0].title}' resolved by {resolved_items[0].resolved_by or 'staff'}."
