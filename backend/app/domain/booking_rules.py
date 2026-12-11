from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
from app.domain.exceptions import (
    BookingAlreadyCancelledError,
    EventAlreadyStartedError,
    InsufficientSeatsError,
    InvalidTicketCountError,
)


def validate_ticket_count(tickets: object) -> None:
    if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
        raise InvalidTicketCountError("Ticket count must be a whole number of at least 1")


def validate_seat_availability(tickets: int, seats_available: int) -> None:
    if tickets > seats_available:
        raise InsufficientSeatsError("Requested tickets exceed available seats")


def validate_event_not_started(event_time: datetime, now: datetime) -> None:
    if event_time <= now:
        raise EventAlreadyStartedError("Cannot book or cancel an event that has already started")


def calculate_total_price(unit_price: Decimal, tickets: int) -> Decimal:
    return (unit_price * tickets).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def validate_cancellable(status: str, event_time: datetime, now: datetime) -> None:
    if status == "CANCELLED":
        raise BookingAlreadyCancelledError("Booking is already cancelled")
    validate_event_not_started(event_time, now)
