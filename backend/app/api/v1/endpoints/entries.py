from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from typing import List, Optional
from app.database import get_db
from app.models.operational_entry import OperationalEntry
from app.schemas.entry import (
    OperationalEntryCreate,
    OperationalEntryUpdate,
    OperationalEntryResolve,
    OperationalEntryResponse,
    CategoryType,
    PriorityType,
    StatusType,
)
from app.services.entry_service import EntryService

router = APIRouter()


@router.get("/search", response_model=List[OperationalEntryResponse])
def search_entries(
    q: Optional[str] = Query(None, description="General search keyword"),
    category: Optional[str] = Query(None, description="Category filter"),
    priority: Optional[str] = Query(None, description="Priority filter"),
    status: Optional[str] = Query(None, description="Status filter (open, resolved)"),
    shift_type: Optional[str] = Query(None, description="Shift filter (morning, evening, night)"),
    location: Optional[str] = Query(None, description="Location or table number filter"),
    affected_item: Optional[str] = Query(None, description="Affected item filter"),
    reporter: Optional[str] = Query(None, description="Reporter filter"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Search operational memory records with multidimensional filters.
    Strictly read-only; performs zero database modifications.
    """
    query = db.query(OperationalEntry)

    if category and category.lower() != "all":
        query = query.filter(OperationalEntry.category == category.lower())
    if priority and priority.lower() != "all":
        query = query.filter(OperationalEntry.priority == priority.lower())
    if status and status.lower() != "all":
        query = query.filter(OperationalEntry.status == status.lower())
    if shift_type and shift_type.lower() != "all":
        query = query.filter(OperationalEntry.shift_type == shift_type.lower())
    if location:
        query = query.filter(OperationalEntry.location.ilike(f"%{location}%"))
    if affected_item:
        query = query.filter(OperationalEntry.affected_item.ilike(f"%{affected_item}%"))
    if reporter:
        query = query.filter(OperationalEntry.logged_by.ilike(f"%{reporter}%"))

    if q:
        search_fmt = f"%{q}%"
        query = query.filter(
            or_(
                OperationalEntry.title.ilike(search_fmt),
                OperationalEntry.transcript.ilike(search_fmt),
                OperationalEntry.logged_by.ilike(search_fmt),
                OperationalEntry.location.ilike(search_fmt),
                OperationalEntry.affected_item.ilike(search_fmt),
                OperationalEntry.reason.ilike(search_fmt)
            )
        )

    return query.order_by(desc(OperationalEntry.created_at)).offset(offset).limit(limit).all()


@router.get("", response_model=List[OperationalEntryResponse])
@router.get("/", response_model=List[OperationalEntryResponse])
def list_entries(
    category: Optional[str] = Query(None, description="Filter by category"),
    priority: Optional[str] = Query(None, description="Filter by priority (urgent, high, medium, low)"),
    status: Optional[str] = Query(None, description="Filter by status (open, in_progress, resolved)"),
    search: Optional[str] = Query(None, description="Search in title, transcript, or reporter"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Retrieve operational memory entries with optional filtering and search.
    """
    return EntryService.get_entries(
        db=db,
        category=category,
        priority=priority,
        status=status,
        search=search,
        limit=limit,
        offset=offset
    )


@router.post("", response_model=OperationalEntryResponse, status_code=201)
@router.post("/", response_model=OperationalEntryResponse, status_code=201)
def create_entry(
    entry_in: OperationalEntryCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new operational memory record preserving verbatim transcript.
    """
    return EntryService.create_entry(db=db, entry_in=entry_in)


@router.get("/{entry_id}", response_model=OperationalEntryResponse)
def get_entry(
    entry_id: int = Path(..., ge=1),
    db: Session = Depends(get_db)
):
    entry = EntryService.get_entry_by_id(db=db, entry_id=entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Operational entry not found")
    return entry


@router.patch("/{entry_id}", response_model=OperationalEntryResponse)
def update_entry(
    update_in: OperationalEntryUpdate,
    entry_id: int = Path(..., ge=1),
    db: Session = Depends(get_db)
):
    entry = EntryService.update_entry(db=db, entry_id=entry_id, update_in=update_in)
    if not entry:
        raise HTTPException(status_code=404, detail="Operational entry not found")
    return entry


@router.post("/{entry_id}/resolve", response_model=OperationalEntryResponse)
def resolve_entry(
    resolve_in: OperationalEntryResolve,
    entry_id: int = Path(..., ge=1),
    db: Session = Depends(get_db)
):
    """
    Mark an operational record as resolved with resolution context and who resolved it.
    """
    existing = EntryService.get_entry_by_id(db=db, entry_id=entry_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Operational entry not found")
    if existing.status == "resolved":
        raise HTTPException(status_code=409, detail="Operational entry is already resolved")

    return EntryService.resolve_entry(db=db, entry_id=entry_id, resolve_in=resolve_in)
