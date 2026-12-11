from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session
from app.api.auth import router as auth_router
from app.api.bookings import router as bookings_router
from app.api.events import router as events_router
from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine, get_db
from app.models.entities import User


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        stmt = insert(User).values(
            name="System Admin",
            email=settings.admin_email.lower(),
            password_hash=hash_password(settings.admin_password),
            role="ADMIN",
        ).on_conflict_do_nothing(index_elements=["email"])
        db.execute(stmt)
        db.commit()
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
for r in (auth_router, events_router, bookings_router):
    app.include_router(r)


@app.get("/api/health", tags=["health"])
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
