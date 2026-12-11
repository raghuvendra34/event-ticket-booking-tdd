import pytest
from app.domain.booking_rules import validate_seat_availability, validate_ticket_count
from app.domain.exceptions import InsufficientSeatsError, InvalidTicketCountError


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
