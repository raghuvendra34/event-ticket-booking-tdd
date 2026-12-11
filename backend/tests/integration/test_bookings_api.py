from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.entities import User


def _seed(tc, db_session, seats: int = 5):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@bk.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    db_session.add_all(users)
    db_session.commit()
    admin_hdr, user_hdr = ({"Authorization": f"Bearer {create_access_token(str(u.id), u.role)}"} for u in users)
    ev = tc.post(
        "/api/events",
        json={
            "event_code": f"BK-{seats}",
            "name": "Concurrency Concert",
            "venue": "Main Stage",
            "category": "concert",
            "event_time": (datetime.now(timezone.utc) + timedelta(days=3)).isoformat(),
            "price": "250.00",
            "seats_available": seats,
        },
        headers=admin_hdr,
    )
    assert ev.status_code == 201
    return user_hdr, ev.json()["id"]


def test_booking_and_cancellation_atomically_update_seats(client, db_session):
    user_hdr, event_id = _seed(client, db_session, seats=5)

    booked = client.post(f"/api/events/{event_id}/book", json={"tickets": 2}, headers=user_hdr)
    assert booked.status_code == 201 and booked.json()["total_price"] == "500.00"
    assert client.get(f"/api/events/{event_id}", headers=user_hdr).json()["seats_available"] == 3

    cancelled = client.post(f"/api/bookings/{booked.json()['id']}/cancel", headers=user_hdr)
    assert cancelled.status_code == 200 and cancelled.json()["status"] == "CANCELLED"
    assert client.get(f"/api/events/{event_id}", headers=user_hdr).json()["seats_available"] == 5


def test_concurrent_bookings_never_oversell_seats(db_session):
    with TestClient(app) as tc:
        user_hdr, event_id = _seed(tc, db_session, seats=5)
        with ThreadPoolExecutor(max_workers=5) as pool:
            results = list(pool.map(lambda _: tc.post(f"/api/events/{event_id}/book", json={"tickets": 2}, headers=user_hdr).status_code, range(5)))

        assert results.count(201) == 2 and results.count(409) == 3
        assert tc.get(f"/api/events/{event_id}", headers=user_hdr).json()["seats_available"] == 1
