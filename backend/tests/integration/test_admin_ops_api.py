from datetime import datetime, timedelta, timezone
from decimal import Decimal
from app.core.security import create_access_token, hash_password
from app.models.entities import Event, User


def test_admin_lists_bookings_and_safely_deletes_events(client, db_session):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@ops.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    event = Event(
        event_code="DEL-101",
        title="Cleanup Test",
        description="",
        venue="Hall C",
        event_time=datetime.now(timezone.utc) + timedelta(days=4),
        capacity=5,
        seats_available=5,
        price=Decimal("200.00"),
    )
    db_session.add_all([*users, event])
    db_session.commit()
    admin_hdr, user_hdr = ({"Authorization": f"Bearer {create_access_token(str(u.id), u.role)}"} for u in users)

    assert client.get("/api/auth/me", headers={"Authorization": "Bearer bad.token"}).status_code == 401
    assert client.get("/api/events/999999").status_code == 404
    assert client.get("/api/bookings", headers=user_hdr).status_code == 403
    assert client.delete(f"/api/events/{event.id}", headers=user_hdr).status_code == 403

    booking_id = client.post("/api/bookings", json={"event_id": event.id, "tickets": 2}, headers=user_hdr).json()["id"]
    listed = client.get("/api/bookings", params={"event_id": event.id}, headers=admin_hdr)
    assert listed.status_code == 200 and len(listed.json()) == 1
    assert client.delete(f"/api/events/{event.id}", headers=admin_hdr).status_code == 409

    client.post(f"/api/bookings/{booking_id}/cancel", headers=user_hdr)
    assert client.delete(f"/api/events/{event.id}", headers=admin_hdr).status_code == 204
    assert client.get(f"/api/events/{event.id}").status_code == 404
