from datetime import datetime, timedelta, timezone
from app.core.security import create_access_token, hash_password
from app.models.entities import User


def test_admin_lists_bookings_and_safely_deletes_events(client, db_session):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@ops.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    db_session.add_all(users)
    db_session.commit()
    admin_hdr, user_hdr = ({"Authorization": f"Bearer {create_access_token(str(u.id), u.role)}"} for u in users)

    event_id = client.post(
        "/api/events",
        json={"event_code": "DEL-101", "name": "Cleanup Test", "venue": "Hall C", "category": "conference", "event_time": (datetime.now(timezone.utc) + timedelta(days=4)).isoformat(), "price": "200.00", "seats_available": 5},
        headers=admin_hdr,
    ).json()["id"]

    assert client.get("/api/auth/me", headers={"Authorization": "Bearer bad.token"}).status_code == 401
    assert client.get("/api/events/999999", headers=user_hdr).status_code == 404
    assert client.get("/api/bookings", headers=user_hdr).status_code == 403
    assert client.delete(f"/api/events/{event_id}", headers=user_hdr).status_code == 403

    booking_id = client.post(f"/api/events/{event_id}/book", json={"tickets": 2}, headers=user_hdr).json()["id"]
    listed = client.get("/api/bookings", params={"event_id": event_id}, headers=admin_hdr)
    assert listed.status_code == 200 and len(listed.json()) == 1
    assert client.delete(f"/api/events/{event_id}", headers=admin_hdr).status_code == 409

    client.post(f"/api/bookings/{booking_id}/cancel", headers=user_hdr)
    assert client.delete(f"/api/events/{event_id}", headers=admin_hdr).status_code == 204
    assert client.get(f"/api/events/{event_id}", headers=user_hdr).status_code == 404
