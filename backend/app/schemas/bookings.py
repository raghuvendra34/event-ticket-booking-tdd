from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class BookingCreate(BaseModel):
    event_id: int
    tickets: int


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: Decimal
    status: str
    created_at: datetime
