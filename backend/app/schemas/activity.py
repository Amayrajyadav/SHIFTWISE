from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    details: str
    created_at: datetime


class HealthResponse(BaseModel):
    status: str
    project: str
    version: str
    database: str
    timestamp: datetime
