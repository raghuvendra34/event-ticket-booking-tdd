from datetime import datetime, timedelta, timezone
from app.core.security import create_access_token, hash_password
from app.models.entities import User


def _headers(db_session):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@ev.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    db_session.add_all(users)
    db_session.commit()
    return tuple({"Authorization": f"Bearer {create_access_token(str(u.id), u.role)}"} for u in users)


def test_events_crud_search_and_add_seats(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    now = datetime.now(timezone.utc)
    future = (now + timedelta(days=5)).isoformat()
    past = (now - timedelta(days=1)).isoformat()

    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401

    payload = {
        "event_code": "ROCK-101",
        "name": "Midnight Rock",
        "description": "Live show",
        "venue": "Arena One",
        "category": "concert",
        "event_time": future,
        "price": "500.00",
        "seats_available": 20,
    }
    assert client.post("/api/events", json=payload, headers=user_hdr).status_code == 403
    ev1 = client.post("/api/events", json=payload, headers=admin_hdr)
    assert ev1.status_code == 201 and ev1.json()["category"] == "concert"
    assert client.post("/api/events", json=payload, headers=admin_hdr).status_code == 409

    ev2 = client.post(
        "/api/events",
        json={**payload, "event_code": "TECH-202", "name": "PyConf", "venue": "Tech Hall", "category": "conference", "price": "1200.00", "event_time": (now + timedelta(days=12)).isoformat()},
        headers=admin_hdr,
    )
    assert ev2.status_code == 201
    client.post(
        "/api/events",
        json={**payload, "event_code": "OLD-001", "name": "Past Expo", "venue": "Old Hall", "category": "sports", "event_time": past},
        headers=admin_hdr,
    )

    upcoming = client.get("/api/events", headers=user_hdr)
    assert upcoming.status_code == 200 and {e["event_code"] for e in upcoming.json()} == {"ROCK-101", "TECH-202"}

    assert len(client.get("/api/events/search", params={"name": "rock", "venue": "arena", "category": "concert"}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"min_price": "1000", "max_price": "1500"}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"start_date": (now + timedelta(days=10)).date().isoformat(), "end_date": (now + timedelta(days=15)).date().isoformat()}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"q": "pyconf"}, headers=user_hdr).json()) == 1

    ev1_id = ev1.json()["id"]
    assert client.put(f"/api/events/{ev1_id}", json={"event_code": "TECH-202"}, headers=admin_hdr).status_code == 409
    updated = client.put(f"/api/events/{ev1_id}", json={"name": "Midnight Rock Live", "price": "550.00"}, headers=admin_hdr)
    assert updated.status_code == 200 and updated.json()["name"] == "Midnight Rock Live"

    assert client.post(f"/api/events/{ev1_id}/add-seats", json={"seats": 10}, headers=user_hdr).status_code == 403
    assert client.post(f"/api/events/{ev1_id}/add-seats", json={"seats": 0}, headers=admin_hdr).status_code == 422
    added = client.post(f"/api/events/{ev1_id}/add-seats", json={"seats": 30}, headers=admin_hdr)
    assert added.status_code == 200 and added.json()["seats_available"] == 50
