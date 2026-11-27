from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime, timezone
from app.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class OperationalEntry(Base):
    __tablename__ = "operational_entries"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    transcript = Column(Text, nullable=False)
    category = Column(String(50), nullable=False, default="general", index=True)
    priority = Column(String(20), nullable=False, default="medium", index=True)
    status = Column(String(20), nullable=False, default="open", index=True)
    shift_type = Column(String(20), nullable=False, default="morning")
    logged_by = Column(String(100), nullable=False, default="Staff Member")

    # Structured metadata extracted from voice/interaction
    location = Column(String(100), nullable=True) # e.g. "Table 4", "Kitchen Prep Area"
    affected_item = Column(String(150), nullable=True) # e.g. "Deep Freezer Gasket", "Biryani Container"
    quantity = Column(String(100), nullable=True) # e.g. "15 boxes", "2 units"
    reason = Column(Text, nullable=True) # e.g. "gasket loose, temp rising"
    responsible_person = Column(String(100), nullable=True) # e.g. "Chef Manoj", "Metro Packaging"

    # Resolution fields
    resolution_notes = Column(Text, nullable=True)
    resolved_by = Column(String(100), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)
