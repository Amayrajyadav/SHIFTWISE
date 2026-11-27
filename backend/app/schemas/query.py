from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from app.schemas.entry import OperationalEntryResponse


class QueryFilters(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    category: Optional[str] = None
    status: Optional[str] = None
    shift_type: Optional[str] = None
    location: Optional[str] = None
    affected_item: Optional[str] = None
    reporter: Optional[str] = None
    is_pending_only: bool = False


class VoiceQueryRequest(BaseModel):
    query: str
    current_shift: Optional[str] = None
    language: str = "en-IN"


class VoiceQueryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    query: str
    extracted_intent: str
    search_filters: QueryFilters
    answer: str
    matching_records: List[OperationalEntryResponse]
    total_matches: int
    clarification_needed: bool = False
    clarification_prompt: Optional[str] = None
