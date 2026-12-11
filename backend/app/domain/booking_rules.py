from app.domain.exceptions import InvalidTicketCountError


def validate_ticket_count(tickets: object) -> None:
    if tickets <= 0:
        raise InvalidTicketCountError("Ticket count must be at least 1")
