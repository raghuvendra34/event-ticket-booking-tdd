from datetime import datetime, timedelta, timezone
from app.core.security import create_access_token, hash_password
from app.models.entities import User


def _seed_user(db_session, email: str, role: str) -> str:
    user = User(name=role.title(), email=email, password_hash=hash_password("Pass1234!"), role=role)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return create_access_token(str(user.id), user.role)


def test_admin_creates_updates_and_public_searches_events(client, db_session):
    admin_token = _seed_user(db_session, "admin@events.com", "ADMIN")
    user_token = _seed_user(db_session, "user@events.com", "USER")
    start_time = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()

    payload = {
        "event_code": "CONF-2026",
        "title": "Distributed Systems Summit",
        "description": "Concurrency and PostgreSQL internals",
        "venue": "Bengaluru Convention Center",
        "event_time": start_time,
        "capacity": 100,
        "price": "1499.00",
    }

    forbidden = client.post("/api/events", json=payload, headers={"Authorization": f"Bearer {user_token}"})
    assert forbidden.status_code == 403

    created = client.post("/api/events", json=payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert created.status_code == 201
    event_id = created.json()["id"]
    assert created.json()["seats_available"] == 100

    dup = client.post("/api/events", json=payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert dup.status_code == 409

    listed = client.get("/api/events", params={"q": "Distributed"})
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    patched = client.patch(
        f"/api/events/{event_id}",
        json={"capacity": 120, "venue": "Hall B"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert patched.status_code == 200
    assert patched.json()["capacity"] == 120
    assert patched.json()["seats_available"] == 120
