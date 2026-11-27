from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class OperationalEntryBase(BaseModel):
    title: str
    transcript: str
    category: str = "general"
    priority: str = "medium"
    shift_type: str = "morning"
    logged_by: str = "Staff Member"
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None


class OperationalEntryCreate(OperationalEntryBase):
    pass


class OperationalEntryUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None
    resolution_notes: Optional[str] = None


class OperationalEntryResolve(BaseModel):
    resolution_notes: str
    resolved_by: str = "Shift Staff"


class OperationalEntryResponse(OperationalEntryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: str
    resolution_notes: Optional[str] = None
    resolved_by: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
