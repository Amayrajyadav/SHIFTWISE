from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
from datetime import datetime
from app.models.operational_entry import OperationalEntry
from app.models.shift_handover import ShiftHandover
from app.models.activity_log import ActivityLog
from app.schemas.handover import ShiftHandoverCreate, ShiftHandoverSummary


class HandoverService:

    @staticmethod
    def get_current_summary(db: Session) -> ShiftHandoverSummary:
        open_entries = db.query(OperationalEntry).filter(
            OperationalEntry.status.in_(["open", "in_progress"])
        ).order_by(desc(OperationalEntry.created_at)).all()

        urgent_count = sum(1 for e in open_entries if e.priority in ["urgent", "high"])

        # Determine current shift name based on current hour
        current_hour = datetime.now().hour
        if 6 <= current_hour < 15:
            current_shift = "Morning Shift"
        elif 15 <= current_hour < 23:
            current_shift = "Evening Shift"
        else:
            current_shift = "Night / Closing Shift"

        return ShiftHandoverSummary(
            open_entries_count=len(open_entries),
            urgent_entries_count=urgent_count,
            active_shift=current_shift,
            current_date=datetime.now().strftime("%d %b %Y"),
            pending_entries=open_entries
        )

    @staticmethod
    def create_handover(db: Session, handover_in: ShiftHandoverCreate) -> ShiftHandover:
        open_count = db.query(OperationalEntry).filter(
            OperationalEntry.status.in_(["open", "in_progress"])
        ).count()

        handover = ShiftHandover(
            shift_type=handover_in.shift_type,
            shift_date=handover_in.shift_date,
            outgoing_lead=handover_in.outgoing_lead,
            incoming_lead=handover_in.incoming_lead,
            summary=handover_in.summary,
            open_items_count=open_count,
            notes=handover_in.notes
        )
        db.add(handover)
        db.commit()
        db.refresh(handover)

        log = ActivityLog(
            action="HANDOVER_COMPLETED",
            entity_type="shift_handover",
            entity_id=handover.id,
            details=f"Shift handover completed from {handover.outgoing_lead} to {handover.incoming_lead} [{handover.shift_type}] with {open_count} pending items"
        )
        db.add(log)
        db.commit()

        return handover

    @staticmethod
    def get_handovers(db: Session, limit: int = 50) -> List[ShiftHandover]:
        return db.query(ShiftHandover).order_by(desc(ShiftHandover.created_at)).limit(limit).all()
