from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.schemas.entry import OperationalEntryResponse


class ShiftHandoverCreate(BaseModel):
    shift_type: str
    shift_date: str
    outgoing_lead: str
    incoming_lead: str
    summary: str
    notes: Optional[str] = None


class ShiftHandoverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    shift_type: str
    shift_date: str
    outgoing_lead: str
    incoming_lead: str
    summary: str
    open_items_count: int
    notes: Optional[str] = None
    created_at: datetime


class ShiftHandoverSummary(BaseModel):
    open_entries_count: int
    urgent_entries_count: int
    active_shift: str
    current_date: str
    pending_entries: List[OperationalEntryResponse]


class ShiftBriefingRequest(BaseModel):
    incoming_shift: Optional[str] = None
    language: str = "en-IN"


class ShiftBriefingCategorized(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    pending_orders: List[OperationalEntryResponse] = []
    kitchen_equipment: List[OperationalEntryResponse] = []
    supplier_delivery: List[OperationalEntryResponse] = []
    customer_front_of_house: List[OperationalEntryResponse] = []
    carried_forward: List[OperationalEntryResponse] = []
    recently_resolved: List[OperationalEntryResponse] = []


class ShiftBriefingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    incoming_shift: str
    previous_shift: str
    total_unresolved_count: int
    high_priority_count: int
    spoken_summary: str
    categorized_items: ShiftBriefingCategorized
    all_unresolved: List[OperationalEntryResponse]
    clarification_needed: bool = False
    clarification_prompt: Optional[str] = None
