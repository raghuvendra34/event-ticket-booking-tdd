class InvalidTicketCountError(ValueError):
    pass


class InsufficientSeatsError(ValueError):
    pass


class EventAlreadyStartedError(ValueError):
    pass


class BookingAlreadyCancelledError(ValueError):
    pass
