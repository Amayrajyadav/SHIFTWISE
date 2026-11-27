from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.schemas.handover import (
    ShiftHandoverCreate,
    ShiftHandoverResponse,
    ShiftHandoverSummary
)
from app.services.handover_service import HandoverService

router = APIRouter()


@router.get("/current-summary", response_model=ShiftHandoverSummary)
def get_current_handover_summary(db: Session = Depends(get_db)):
    """
    Returns live summary of open items and pending issues for the current shift handover.
    """
    return HandoverService.get_current_summary(db=db)


@router.get("", response_model=List[ShiftHandoverResponse])
@router.get("/", response_model=List[ShiftHandoverResponse])
def list_handovers(limit: int = 50, db: Session = Depends(get_db)):
    """
    Retrieve past completed shift handovers.
    """
    return HandoverService.get_handovers(db=db, limit=limit)


@router.post("", response_model=ShiftHandoverResponse, status_code=201)
@router.post("/", response_model=ShiftHandoverResponse, status_code=201)
def create_handover(
    handover_in: ShiftHandoverCreate,
    db: Session = Depends(get_db)
):
    """
    Record an official shift handover between outgoing and incoming leads.
    """
    return HandoverService.create_handover(db=db, handover_in=handover_in)
