from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime, timezone
from app.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class ShiftHandover(Base):
    __tablename__ = "shift_handovers"

    id = Column(Integer, primary_key=True, index=True)
    shift_type = Column(String(30), nullable=False)
    shift_date = Column(String(20), nullable=False)
    outgoing_lead = Column(String(100), nullable=False)
    incoming_lead = Column(String(100), nullable=False)
    summary = Column(Text, nullable=False)
    open_items_count = Column(Integer, default=0, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)
