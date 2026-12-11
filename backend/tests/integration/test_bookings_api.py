from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from fastapi.testclient import TestClient
from app.core.security import create_access_token, hash_password
from app.main import app as fastapi_app
from app.models.entities import Event, User


def _seed_user_and_event(db_session, capacity: int = 10):
    pw = hash_password("Pass1234!")
    users = [User(name=n, email=f"{n.lower()}@example.com", password_hash=pw, role="USER") for n in ("Buyer", "Other")]
    event = Event(
        event_code="RACE-101",
        title="Live Concert",
        description="Front row",
        venue="Arena",
        event_time=datetime.now(timezone.utc) + timedelta(days=3),
        capacity=capacity,
        seats_available=capacity,
        price=Decimal("250.00"),
    )
    db_session.add_all([*users, event])
    db_session.commit()
    return *(create_access_token(str(u.id), "USER") for u in users), event.id


def test_booking_and_cancellation_atomically_update_seats(client, db_session):
    buyer_token, other_token, event_id = _seed_user_and_event(db_session, capacity=5)
    buyer_hdr, other_hdr = {"Authorization": f"Bearer {buyer_token}"}, {"Authorization": f"Bearer {other_token}"}

    booked = client.post("/api/bookings", json={"event_id": event_id, "tickets": 3}, headers=buyer_hdr)
    assert booked.status_code == 201 and booked.json()["total_price"] == "750.00"
    assert client.get(f"/api/events/{event_id}").json()["seats_available"] == 2

    bid = booked.json()["id"]
    assert client.post(f"/api/bookings/{bid}/cancel", headers=other_hdr).status_code == 403

    cancelled = client.post(f"/api/bookings/{bid}/cancel", headers=buyer_hdr)
    assert cancelled.status_code == 200 and cancelled.json()["status"] == "CANCELLED"
    assert client.get(f"/api/events/{event_id}").json()["seats_available"] == 5
    assert client.post(f"/api/bookings/{bid}/cancel", headers=buyer_hdr).status_code == 409


def test_concurrent_bookings_never_oversell_seats(db_session):
    _, _, event_id = _seed_user_and_event(db_session, capacity=2)
    pw = hash_password("Pass1234!")
    users = [User(name=f"U{i}", email=f"u{i}@example.com", password_hash=pw, role="USER") for i in range(5)]
    db_session.add_all(users)
    db_session.commit()
    tokens = [create_access_token(str(u.id), "USER") for u in users]

    with TestClient(fastapi_app) as http:
        with ThreadPoolExecutor(max_workers=5) as pool:
            statuses = list(
                pool.map(
                    lambda t: http.post(
                        "/api/bookings",
                        json={"event_id": event_id, "tickets": 1},
                        headers={"Authorization": f"Bearer {t}"},
                    ).status_code,
                    tokens,
                )
            )

    assert statuses.count(201) == 2 and statuses.count(409) == 3
    db_session.expire_all()
    assert db_session.get(Event, event_id).seats_available == 0
