from contextlib import asynccontextmanager
from fastapi import FastAPI
from sqlalchemy import select
from app.api.auth import router as auth_router
from app.api.events import router as events_router
from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models.entities import User


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.email == settings.admin_email.lower())):
            db.add(User(
                name="System Admin",
                email=settings.admin_email.lower(),
                password_hash=hash_password(settings.admin_password),
                role="ADMIN",
            ))
            db.commit()
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
app.include_router(auth_router)
app.include_router(events_router)
