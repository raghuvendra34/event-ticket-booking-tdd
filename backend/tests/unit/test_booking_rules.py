from datetime import datetime, timezone
from decimal import Decimal
import pytest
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


@pytest.mark.parametrize("tickets", [0, -1, -5, 1.5, True, False, "2", None])
def test_rejects_invalid_ticket_counts(tickets):
    with pytest.raises(InvalidTicketCountError):
        validate_ticket_count(tickets)


def test_accepts_positive_integer_tickets():
    validate_ticket_count(1)
    validate_ticket_count(5)


def test_rejects_booking_when_tickets_exceed_available_seats():
    with pytest.raises(InsufficientSeatsError):
        validate_seat_availability(tickets=5, seats_available=4)


def test_rejects_booking_for_past_or_started_event():
    now = datetime(2026, 12, 15, 18, 0, tzinfo=timezone.utc)
    with pytest.raises(EventAlreadyStartedError):
        validate_event_not_started(event_time=now, now=now)


def test_calculates_exact_total_price_snapshot():
    assert calculate_total_price(Decimal("499.50"), 3) == Decimal("1498.50")


def test_rejects_cancelling_already_cancelled_or_started_booking():
    now = datetime(2026, 12, 15, 18, 0, tzinfo=timezone.utc)
    future = datetime(2026, 12, 16, 18, 0, tzinfo=timezone.utc)
    with pytest.raises(BookingAlreadyCancelledError):
        validate_cancellable(status="CANCELLED", event_time=future, now=now)
    with pytest.raises(EventAlreadyStartedError):
        validate_cancellable(status="CONFIRMED", event_time=now, now=now)
