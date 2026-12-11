from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field


class EventCreate(BaseModel):
    event_code: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=200)
    description: str = ""
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=60)
    event_time: datetime
    price: Decimal = Field(ge=0)
    seats_available: int = Field(ge=0)


class EventUpdate(BaseModel):
    event_code: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=60)
    event_time: datetime | None = None
    price: Decimal | None = Field(default=None, ge=0)
    seats_available: int | None = Field(default=None, ge=0)


class AddSeatsRequest(BaseModel):
    seats: int = Field(strict=True, ge=1)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    description: str
    venue: str
    category: str
    event_time: datetime
    price: Decimal
    seats_available: int
