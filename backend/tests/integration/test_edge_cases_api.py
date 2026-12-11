from datetime import datetime, timedelta, timezone
from decimal import Decimal
from app.core.security import create_access_token, hash_password
from app.models.entities import Event, User


def _seed(db_session, offset_days: int = 2, capacity: int = 5):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@edge.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    event = Event(
        event_code=f"EDGE-{offset_days}",
        title="Edge Event",
        description="",
        venue="Hall A",
        event_time=datetime.now(timezone.utc) + timedelta(days=offset_days),
        capacity=capacity,
        seats_available=capacity,
        price=Decimal("100.00"),
    )
    db_session.add_all([*users, event])
    db_session.commit()
    return *(create_access_token(str(u.id), u.role) for u in users), event.id


def test_health_endpoint_checks_database(client):
    res = client.get("/api/health")
    assert res.status_code == 200 and res.json() == {"status": "ok"}


def test_booking_and_event_edge_cases(client, db_session):
    admin_t, user_t, future_id = _seed(db_session, offset_days=2, capacity=5)
    admin_hdr, user_hdr = {"Authorization": f"Bearer {admin_t}"}, {"Authorization": f"Bearer {user_t}"}

    assert client.post("/api/bookings", json={"event_id": future_id, "tickets": 0}, headers=user_hdr).status_code == 422

    booked = client.post("/api/bookings", json={"event_id": future_id, "tickets": 3}, headers=user_hdr)
    assert booked.status_code == 201
    assert len(client.get("/api/bookings/me", headers=user_hdr).json()) == 1

    assert client.patch(f"/api/events/{future_id}", json={"capacity": 2}, headers=admin_hdr).status_code == 409

    admin_cancel = client.post(f"/api/bookings/{booked.json()['id']}/cancel", headers=admin_hdr)
    assert admin_cancel.status_code == 200
    assert client.get(f"/api/events/{future_id}").json()["seats_available"] == 5

    past = Event(
        event_code="PAST-1",
        title="Expired",
        description="",
        venue="Hall A",
        event_time=datetime.now(timezone.utc) - timedelta(hours=1),
        capacity=5,
        seats_available=5,
        price=Decimal("50.00"),
    )
    db_session.add(past)
    db_session.commit()
    assert client.post("/api/bookings", json={"event_id": past.id, "tickets": 1}, headers=user_hdr).status_code == 409
