from datetime import datetime, timedelta, timezone
from app.core.security import create_access_token, hash_password
from app.models.entities import User


def test_health_endpoint_checks_database(client):
    res = client.get("/api/health")
    assert res.status_code == 200 and res.json() == {"status": "ok"}


def test_booking_and_owner_only_cancellation_edge_cases(client, db_session):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@edge.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    db_session.add_all(users)
    db_session.commit()
    admin_hdr, user_hdr = ({"Authorization": f"Bearer {create_access_token(str(u.id), u.role)}"} for u in users)

    now = datetime.now(timezone.utc)
    future_id = client.post(
        "/api/events",
        json={"event_code": "FUT-1", "name": "Future Show", "venue": "Hall A", "category": "theatre", "event_time": (now + timedelta(days=2)).isoformat(), "price": "100.00", "seats_available": 5},
        headers=admin_hdr,
    ).json()["id"]
    past_id = client.post(
        "/api/events",
        json={"event_code": "PAST-1", "name": "Past Show", "venue": "Hall A", "category": "sports", "event_time": (now - timedelta(hours=1)).isoformat(), "price": "50.00", "seats_available": 5},
        headers=admin_hdr,
    ).json()["id"]

    assert client.post(f"/api/events/{future_id}/book", json={"tickets": 0}, headers=user_hdr).status_code == 422
    assert client.post(f"/api/events/{future_id}/book", json={"tickets": True}, headers=user_hdr).status_code == 422
    assert client.post(f"/api/events/{past_id}/book", json={"tickets": 1}, headers=user_hdr).status_code == 409
    assert client.post("/api/events/999999/book", json={"tickets": 1}, headers=user_hdr).status_code == 404

    booked = client.post(f"/api/events/{future_id}/book", json={"tickets": 3}, headers=user_hdr)
    assert booked.status_code == 201 and len(client.get("/api/bookings/me", headers=user_hdr).json()) == 1

    booking_id = booked.json()["id"]
    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=admin_hdr).status_code == 403
    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=user_hdr).status_code == 200
    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=user_hdr).status_code == 409
    assert client.post("/api/bookings/999999/cancel", headers=user_hdr).status_code == 404
