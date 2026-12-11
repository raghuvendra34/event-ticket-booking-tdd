from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, require_admin
from app.db.session import get_db
from app.domain.booking_rules import (
    calculate_total_price,
    validate_cancellable,
    validate_event_not_started,
    validate_seat_availability,
    validate_ticket_count,
)
from app.domain.exceptions import (
    BookingAlreadyCancelledError,
    EventAlreadyStartedError,
    InsufficientSeatsError,
    InvalidTicketCountError,
)
from app.models.entities import Booking, Event, User
from app.schemas.bookings import BookingCreate, BookingResponse

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("", response_model=list[BookingResponse])
def list_all_bookings(event_id: int | None = None, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    stmt = select(Booking).order_by(Booking.created_at.desc())
    if event_id is not None:
        stmt = stmt.where(Booking.event_id == event_id)
    return list(db.scalars(stmt))


@router.get("/me", response_model=list[BookingResponse])
def list_my_bookings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return list(db.scalars(select(Booking).where(Booking.user_id == current_user.id).order_by(Booking.created_at.desc())))


@router.post("", response_model=BookingResponse, status_code=201)
def create_booking(payload: BookingCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        validate_ticket_count(payload.tickets)
    except InvalidTicketCountError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    if not (event := db.scalar(select(Event).where(Event.id == payload.event_id).with_for_update())):
        raise HTTPException(status_code=404, detail="Event not found")

    try:
        validate_event_not_started(event.event_time, datetime.now(timezone.utc))
        validate_seat_availability(payload.tickets, event.seats_available)
    except (EventAlreadyStartedError, InsufficientSeatsError) as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc))

    event.seats_available -= payload.tickets
    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=payload.tickets,
        total_price=calculate_total_price(event.price, payload.tickets),
        status="CONFIRMED",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(booking_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (booking := db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update())):
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not permitted to cancel this booking")

    event = db.scalar(select(Event).where(Event.id == booking.event_id).with_for_update())
    try:
        validate_cancellable(booking.status, event.event_time, datetime.now(timezone.utc))
    except (BookingAlreadyCancelledError, EventAlreadyStartedError) as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc))

    booking.status = "CANCELLED"
    event.seats_available += booking.tickets
    db.commit()
    db.refresh(booking)
    return booking
