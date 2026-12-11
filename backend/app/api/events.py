from datetime import date, datetime, time, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, require_admin
from app.db.session import get_db
from app.models.entities import Booking, Event, User
from app.schemas.events import AddSeatsRequest, EventCreate, EventResponse, EventUpdate

router = APIRouter(prefix="/api/events", tags=["events"])


def _to_utc(val: datetime | date, end: bool = False) -> datetime:
    if isinstance(val, datetime):
        return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
    return datetime.combine(val, time.max if end else time.min, tzinfo=timezone.utc)


@router.get("", response_model=list[EventResponse])
def list_upcoming_events(_: User = Depends(get_current_user), db: Session = Depends(get_db)):
    stmt = select(Event).where(Event.event_time > datetime.now(timezone.utc)).order_by(Event.event_time.asc())
    return list(db.scalars(stmt))


@router.get("/search", response_model=list[EventResponse])
def search_events(
    q: str | None = None,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: datetime | date | None = None,
    end_date: datetime | date | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Event).order_by(Event.event_time.asc())
    if q:
        p = f"%{q.strip()}%"
        stmt = stmt.where(or_(Event.name.ilike(p), Event.venue.ilike(p), Event.category.ilike(p), Event.event_code.ilike(p)))
    if name:
        stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue:
        stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category:
        stmt = stmt.where(Event.category.ilike(category.strip()))
    if start_date is not None:
        stmt = stmt.where(Event.event_time >= _to_utc(start_date))
    if end_date is not None:
        stmt = stmt.where(Event.event_time <= _to_utc(end_date, end=True))
    if min_price is not None:
        stmt = stmt.where(Event.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Event.price <= max_price)
    return list(db.scalars(stmt))


@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int, _: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (event := db.get(Event, event_id)):
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.post("", response_model=EventResponse, status_code=201)
def create_event(payload: EventCreate, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    code = payload.event_code.strip().upper()
    if db.scalar(select(Event).where(Event.event_code == code)):
        raise HTTPException(status_code=409, detail="Event code already exists")
    data = payload.model_dump(exclude={"event_code", "category"})
    event = Event(**data, event_code=code, category=payload.category.strip().lower())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=EventResponse)
def update_event(event_id: int, payload: EventUpdate, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    if not (event := db.get(Event, event_id)):
        raise HTTPException(status_code=404, detail="Event not found")
    updates = payload.model_dump(exclude_unset=True)
    if "event_code" in updates:
        code = updates["event_code"].strip().upper()
        if db.scalar(select(Event).where(Event.event_code == code, Event.id != event_id)):
            raise HTTPException(status_code=409, detail="Event code already exists")
        updates["event_code"] = code
    if "category" in updates:
        updates["category"] = updates["category"].strip().lower()
    for field, value in updates.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(event_id: int, payload: AddSeatsRequest, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    if not (event := db.scalar(select(Event).where(Event.id == event_id).with_for_update())):
        raise HTTPException(status_code=404, detail="Event not found")
    event.seats_available += payload.seats
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: int, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    if not (event := db.get(Event, event_id)):
        raise HTTPException(status_code=404, detail="Event not found")
    if db.scalar(select(Booking.id).where(Booking.event_id == event_id, Booking.status == "CONFIRMED").limit(1)):
        raise HTTPException(status_code=409, detail="Cannot delete event with active bookings")
    db.execute(delete(Booking).where(Booking.event_id == event_id))
    db.delete(event)
    db.commit()
