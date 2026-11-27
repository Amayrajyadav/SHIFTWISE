from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.schemas.activity import ActivityLogResponse
from app.services.activity_service import ActivityService

router = APIRouter()


@router.get("", response_model=List[ActivityLogResponse])
@router.get("/", response_model=List[ActivityLogResponse])
def list_activities(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    """
    Retrieve audit and activity timeline of all operational updates and handovers.
    """
    return ActivityService.get_activities(db=db, limit=limit)
