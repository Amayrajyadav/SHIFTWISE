from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional, Literal
from datetime import datetime

CategoryType = Literal[
    "kitchen",
    "inventory",
    "maintenance",
    "front_of_house",
    "staff",
    "general",
]
PriorityType = Literal["urgent", "high", "medium", "low"]
StatusType = Literal["open", "in_progress", "resolved"]


class OperationalEntryBase(BaseModel):
    title: str
    transcript: str
    category: CategoryType = "general"
    priority: PriorityType = "medium"
    shift_type: str = "morning"
    logged_by: str = "Staff Member"
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None

    @field_validator("title", "transcript")
    @classmethod
    def must_not_be_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()


class OperationalEntryCreate(OperationalEntryBase):
    pass


class OperationalEntryUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[CategoryType] = None
    priority: Optional[PriorityType] = None
    status: Optional[StatusType] = None
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None
    resolution_notes: Optional[str] = None

    @field_validator("title")
    @classmethod
    def title_if_present_not_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("Title cannot be empty")
        return v.strip() if v is not None else v


class OperationalEntryResolve(BaseModel):
    resolution_notes: str
    resolved_by: str = "Shift Staff"

    @field_validator("resolution_notes")
    @classmethod
    def resolution_notes_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Resolution notes cannot be empty")
        return v.strip()

    @field_validator("resolved_by")
    @classmethod
    def resolved_by_default(cls, v: str) -> str:
        return v.strip() if v and v.strip() else "Shift Staff"


class OperationalEntryResponse(OperationalEntryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: str
    resolution_notes: Optional[str] = None
    resolved_by: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
