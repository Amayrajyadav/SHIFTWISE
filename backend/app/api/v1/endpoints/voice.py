from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.voice import (
    VoiceAnalyzeRequest,
    VoiceAnalyzeResponse,
    VoiceConfirmRequest,
    VoiceProcessRequest,
    VoiceProcessResponse
)
from app.schemas.query import VoiceQueryRequest, VoiceQueryResponse
from app.schemas.entry import OperationalEntryCreate, OperationalEntryResponse
from app.services.voice_parser import VoiceParserService
from app.services.entry_service import EntryService
from app.services.retrieval_service import RetrievalService

router = APIRouter()


@router.post("/query", response_model=VoiceQueryResponse)
def query_operational_memory(
    request: VoiceQueryRequest,
    db: Session = Depends(get_db)
):
    """
    Conversational Retrieval Endpoint (Milestone 3).
    Understands natural language questions, searches persistent operational memory,
    and returns a factual response with source attribution.
    CRITICAL: Strictly read-only; performs zero database writes.
    """
    if not request.query or not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    return RetrievalService.answer_query(
        db=db,
        query=request.query.strip(),
        current_shift=request.current_shift
    )


@router.post("/analyze", response_model=VoiceAnalyzeResponse)
def analyze_voice_transcript(
    request: VoiceAnalyzeRequest
):
    """
    Stage A (ANALYZE): Analyzes spoken transcript and extracts structured operational fields.
    CRITICAL: Does NOT create or write any database record. Persistence occurs only upon explicit confirmation.
    """
    if not request.transcript or not request.transcript.strip():
        raise HTTPException(status_code=400, detail="Voice transcript cannot be empty")

    parsed = VoiceParserService.parse_transcript(
        raw_transcript=request.transcript,
        shift_type=request.shift_type,
        logged_by=request.logged_by
    )

    return VoiceAnalyzeResponse(
        parsed_title=parsed["parsed_title"],
        category=parsed["category"],
        priority=parsed["priority"],
        location=parsed["location"],
        affected_item=parsed["affected_item"],
        quantity=parsed["quantity"],
        reason=parsed["reason"],
        responsible_person=parsed["responsible_person"],
        status="open",
        shift_type=parsed["shift_type"],
        logged_by=parsed["logged_by"],
        original_transcript=parsed["original_transcript"],
        detected_keywords=parsed["detected_keywords"],
        clarification_needed=parsed["clarification_needed"],
        clarification_prompt=parsed["clarification_prompt"]
    )


@router.post("/confirm", response_model=OperationalEntryResponse, status_code=201)
def confirm_voice_entry(
    request: VoiceConfirmRequest,
    db: Session = Depends(get_db)
):
    """
    Stage B (CONFIRM): Explicit employee approval. Creates and commits the verified
    operational memory record in SQLite, strictly preserving the verbatim transcript.
    """
    if not request.transcript or not request.transcript.strip():
        raise HTTPException(status_code=400, detail="Voice transcript cannot be empty")

    if not request.title or not request.title.strip():
        raise HTTPException(status_code=400, detail="Operational issue title cannot be empty")

    entry_create = OperationalEntryCreate(
        title=request.title.strip(),
        transcript=request.transcript.strip(),
        category=request.category,
        priority=request.priority,
        shift_type=request.shift_type,
        logged_by=request.logged_by,
        location=request.location,
        affected_item=request.affected_item,
        quantity=request.quantity,
        reason=request.reason,
        responsible_person=request.responsible_person
    )

    created_record = EntryService.create_entry(db=db, entry_in=entry_create)
    return created_record


@router.post("/process", response_model=VoiceProcessResponse)
def process_voice_transcript(
    request: VoiceProcessRequest,
    db: Session = Depends(get_db)
):
    """
    Backward-compatible single-step endpoint.
    If auto_commit is False, persists nothing and returns analysis only.
    """
    if not request.transcript or not request.transcript.strip():
        raise HTTPException(status_code=400, detail="Voice transcript cannot be empty")

    parsed = VoiceParserService.parse_transcript(
        raw_transcript=request.transcript,
        shift_type=request.shift_type,
        logged_by=request.logged_by
    )

    saved_entry = None
    if request.auto_commit:
        entry_create = OperationalEntryCreate(
            title=parsed["parsed_title"],
            transcript=parsed["original_transcript"],
            category=parsed["category"],
            priority=parsed["priority"],
            shift_type=request.shift_type,
            logged_by=request.logged_by,
            location=parsed["location"],
            affected_item=parsed["affected_item"],
            quantity=parsed["quantity"],
            reason=parsed["reason"],
            responsible_person=parsed["responsible_person"]
        )
        created_record = EntryService.create_entry(db=db, entry_in=entry_create)
        saved_entry = OperationalEntryResponse.model_validate(created_record)

    return VoiceProcessResponse(
        parsed_title=parsed["parsed_title"],
        category=parsed["category"],
        priority=parsed["priority"],
        location=parsed["location"],
        affected_item=parsed["affected_item"],
        quantity=parsed["quantity"],
        reason=parsed["reason"],
        responsible_person=parsed["responsible_person"],
        original_transcript=parsed["original_transcript"],
        detected_keywords=parsed["detected_keywords"],
        auto_committed=request.auto_commit,
        entry=saved_entry
    )
