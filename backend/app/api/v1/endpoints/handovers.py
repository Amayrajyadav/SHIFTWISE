from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.schemas.handover import (
    ShiftHandoverCreate,
    ShiftHandoverResponse,
    ShiftHandoverSummary,
    ShiftBriefingRequest,
    ShiftBriefingResponse
)
from app.services.handover_service import HandoverService
from app.services.briefing_service import BriefingService

router = APIRouter()


@router.post("/briefing", response_model=ShiftBriefingResponse)
def generate_shift_briefing_post(
    request: ShiftBriefingRequest,
    db: Session = Depends(get_db)
):
    """
    Intelligent Shift Handover Briefing Engine (Milestone 4).
    Synthesizes actionable, voice-accessible briefings from persistent operational records.
    Strictly read-only: creates no records, mutates zero database state.
    """
    return BriefingService.generate_briefing(db=db, incoming_shift=request.incoming_shift)


@router.get("/briefing", response_model=ShiftBriefingResponse)
def generate_shift_briefing_get(
    incoming_shift: Optional[str] = Query(None, description="Incoming shift name (morning, afternoon, evening, night)"),
    db: Session = Depends(get_db)
):
    """
    GET accessor for Intelligent Shift Handover Briefing.
    """
    return BriefingService.generate_briefing(db=db, incoming_shift=incoming_shift)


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
