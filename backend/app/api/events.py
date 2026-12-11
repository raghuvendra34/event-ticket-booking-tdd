from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from app.api.deps import require_admin
from app.db.session import get_db
from app.models.entities import Event, User
from app.schemas.events import EventCreate, EventResponse, EventUpdate

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventResponse])
def list_events(q: str | None = Query(default=None), db: Session = Depends(get_db)):
    stmt = select(Event).order_by(Event.event_time.asc())
    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Event.title.ilike(pattern), Event.venue.ilike(pattern), Event.event_code.ilike(pattern)))
    return list(db.scalars(stmt))


@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    return event


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(payload: EventCreate, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    code = payload.event_code.strip().upper()
    if db.scalar(select(Event).where(Event.event_code == code)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Event code already exists")
    event = Event(**payload.model_dump(exclude={"event_code"}), event_code=code, seats_available=payload.capacity)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.patch("/{event_id}", response_model=EventResponse)
def update_event(event_id: int, payload: EventUpdate, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    event = db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    updates = payload.model_dump(exclude_unset=True)
    if "capacity" in updates:
        booked = event.capacity - event.seats_available
        if updates["capacity"] < booked:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Capacity cannot be less than booked seats")
        event.seats_available = updates["capacity"] - booked
    for field, value in updates.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event
