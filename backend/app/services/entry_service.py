from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from typing import Optional, List
from datetime import datetime, timezone
from app.models.operational_entry import OperationalEntry
from app.models.activity_log import ActivityLog
from app.schemas.entry import OperationalEntryCreate, OperationalEntryUpdate, OperationalEntryResolve


class EntryService:

    @staticmethod
    def create_entry(db: Session, entry_in: OperationalEntryCreate) -> OperationalEntry:
        entry = OperationalEntry(
            title=entry_in.title,
            transcript=entry_in.transcript,
            category=entry_in.category,
            priority=entry_in.priority,
            shift_type=entry_in.shift_type,
            logged_by=entry_in.logged_by,
            location=entry_in.location,
            affected_item=entry_in.affected_item,
            quantity=entry_in.quantity,
            reason=entry_in.reason,
            responsible_person=entry_in.responsible_person,
            status="open"
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)

        # Audit activity
        log = ActivityLog(
            action="ENTRY_CREATED",
            entity_type="operational_entry",
            entity_id=entry.id,
            details=f"New operational record created: '{entry.title}' [{entry.category} | {entry.priority}]"
        )
        db.add(log)
        db.commit()

        return entry

    @staticmethod
    def get_entries(
        db: Session,
        category: Optional[str] = None,
        priority: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[OperationalEntry]:
        query = db.query(OperationalEntry)

        if category and category.lower() != "all":
            query = query.filter(OperationalEntry.category == category.lower())
        if priority and priority.lower() != "all":
            query = query.filter(OperationalEntry.priority == priority.lower())
        if status and status.lower() != "all":
            query = query.filter(OperationalEntry.status == status.lower())
        if search:
            search_fmt = f"%{search}%"
            query = query.filter(
                or_(
                    OperationalEntry.title.ilike(search_fmt),
                    OperationalEntry.transcript.ilike(search_fmt),
                    OperationalEntry.logged_by.ilike(search_fmt),
                    OperationalEntry.location.ilike(search_fmt),
                    OperationalEntry.affected_item.ilike(search_fmt)
                )
            )

        return query.order_by(desc(OperationalEntry.created_at)).offset(offset).limit(limit).all()

    @staticmethod
    def get_entry_by_id(db: Session, entry_id: int) -> Optional[OperationalEntry]:
        return db.query(OperationalEntry).filter(OperationalEntry.id == entry_id).first()

    @staticmethod
    def resolve_entry(db: Session, entry_id: int, resolve_in: OperationalEntryResolve) -> Optional[OperationalEntry]:
        entry = db.query(OperationalEntry).filter(OperationalEntry.id == entry_id).first()
        if not entry:
            return None

        entry.status = "resolved"
        entry.resolution_notes = resolve_in.resolution_notes
        entry.resolved_by = resolve_in.resolved_by
        entry.resolved_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(entry)

        log = ActivityLog(
            action="ENTRY_RESOLVED",
            entity_type="operational_entry",
            entity_id=entry.id,
            details=f"Resolved '{entry.title}' by {resolve_in.resolved_by}: {resolve_in.resolution_notes}"
        )
        db.add(log)
        db.commit()

        return entry

    @staticmethod
    def update_entry(db: Session, entry_id: int, update_in: OperationalEntryUpdate) -> Optional[OperationalEntry]:
        entry = db.query(OperationalEntry).filter(OperationalEntry.id == entry_id).first()
        if not entry:
            return None

        update_data = update_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(entry, field, value)

        db.commit()
        db.refresh(entry)

        log = ActivityLog(
            action="ENTRY_UPDATED",
            entity_type="operational_entry",
            entity_id=entry.id,
            details=f"Updated operational record '{entry.title}'"
        )
        db.add(log)
        db.commit()

        return entry
