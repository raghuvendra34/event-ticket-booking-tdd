from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field


class EventCreate(BaseModel):
    event_code: str = Field(min_length=2, max_length=64)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    venue: str = Field(min_length=1, max_length=200)
    event_time: datetime
    capacity: int = Field(ge=1)
    price: Decimal = Field(ge=Decimal("0.00"), decimal_places=2)


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    event_time: datetime | None = None
    capacity: int | None = Field(default=None, ge=1)
    price: Decimal | None = Field(default=None, ge=Decimal("0.00"), decimal_places=2)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    title: str
    description: str
    venue: str
    event_time: datetime
    capacity: int
    seats_available: int
    price: Decimal
