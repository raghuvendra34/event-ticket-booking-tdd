from app.domain.exceptions import InsufficientSeatsError, InvalidTicketCountError


def validate_ticket_count(tickets: object) -> None:
    if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
        raise InvalidTicketCountError("Ticket count must be a whole number of at least 1")


def validate_seat_availability(tickets: int, seats_available: int) -> None:
    if tickets > seats_available:
        raise InsufficientSeatsError("Requested tickets exceed available seats")


def validate_event_not_started(event_time, now) -> None:
    pass
