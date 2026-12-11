import pytest
from app.domain.booking_rules import validate_ticket_count
from app.domain.exceptions import InvalidTicketCountError


def test_rejects_zero_tickets():
    with pytest.raises(InvalidTicketCountError):
        validate_ticket_count(0)


def test_rejects_negative_tickets():
    with pytest.raises(InvalidTicketCountError):
        validate_ticket_count(-1)
