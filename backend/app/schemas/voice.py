from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from app.schemas.entry import OperationalEntryResponse, CategoryType, PriorityType


class VoiceAnalyzeRequest(BaseModel):
    transcript: str
    shift_type: str = "morning"
    logged_by: str = "Staff Member"
    language: str = "en-IN"


class VoiceAnalyzeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    parsed_title: str
    category: str
    priority: str
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None
    status: str = "open"
    shift_type: str
    logged_by: str
    original_transcript: str
    detected_keywords: List[str]
    clarification_needed: bool = False
    clarification_prompt: Optional[str] = None


class VoiceConfirmRequest(BaseModel):
    title: str
    transcript: str
    category: CategoryType
    priority: PriorityType
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None
    shift_type: str = "morning"
    logged_by: str = "Staff Member"


# Backward-compatible schemas for Milestone 1
class VoiceProcessRequest(BaseModel):
    transcript: str
    shift_type: str = "morning"
    logged_by: str = "Staff Member"
    auto_commit: bool = False


class VoiceProcessResponse(BaseModel):
    parsed_title: str
    category: str
    priority: str
    location: Optional[str] = None
    affected_item: Optional[str] = None
    quantity: Optional[str] = None
    reason: Optional[str] = None
    responsible_person: Optional[str] = None
    original_transcript: str
    detected_keywords: List[str]
    auto_committed: bool
    entry: Optional[OperationalEntryResponse] = None
