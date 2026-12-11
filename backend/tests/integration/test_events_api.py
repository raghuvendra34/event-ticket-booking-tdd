from datetime import datetime, timedelta, timezone
from app.core.security import create_access_token, hash_password
from app.models.entities import User


def _headers(db_session):
    pw = hash_password("Pass1234!")
    users = [User(name=r, email=f"{r.lower()}@ev.com", password_hash=pw, role=r) for r in ("ADMIN", "USER")]
    db_session.add_all(users)
    db_session.commit()
    return tuple({"Authorization": f"Bearer {create_access_token(str(u.id), u.role)}"} for u in users)


def _event_payload(code: str = "ROCK-101", days: int = 5, **overrides):
    base = {
        "event_code": code,
        "name": "Midnight Rock",
        "description": "Live show",
        "venue": "Arena One",
        "category": "concert",
        "event_time": (datetime.now(timezone.utc) + timedelta(days=days)).isoformat(),
        "price": "500.00",
        "seats_available": 20,
    }
    return {**base, **overrides}


def test_events_and_search_require_authentication(client):
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401


def test_create_event_requires_admin_and_normalizes_fields(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    assert client.post("/api/events", json=_event_payload(), headers=user_hdr).status_code == 403
    res = client.post("/api/events", json=_event_payload(event_code=" rock-101 ", category="Concert"), headers=admin_hdr)
    assert res.status_code == 201 and res.json()["event_code"] == "ROCK-101" and res.json()["category"] == "concert"


def test_create_event_rejects_duplicate_event_code(client, db_session):
    admin_hdr, _ = _headers(db_session)
    assert client.post("/api/events", json=_event_payload(), headers=admin_hdr).status_code == 201
    assert client.post("/api/events", json=_event_payload(), headers=admin_hdr).status_code == 409


def test_list_events_returns_only_upcoming_events(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    client.post("/api/events", json=_event_payload("UP-1", days=5), headers=admin_hdr)
    client.post("/api/events", json=_event_payload("OLD-1", days=-1), headers=admin_hdr)
    res = client.get("/api/events", headers=user_hdr)
    assert res.status_code == 200 and [e["event_code"] for e in res.json()] == ["UP-1"]


def test_search_events_filters_by_name_venue_category_and_keyword(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    client.post("/api/events", json=_event_payload("ROCK-101"), headers=admin_hdr)
    client.post("/api/events", json=_event_payload("TECH-202", name="PyConf", venue="Tech Hall", category="conference"), headers=admin_hdr)
    assert len(client.get("/api/events/search", params={"name": "rock"}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"venue": "tech"}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"category": "conference"}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"q": "pyconf"}, headers=user_hdr).json()) == 1


def test_search_events_filters_by_date_range_and_price_range(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    now = datetime.now(timezone.utc)
    client.post("/api/events", json=_event_payload("EARLY-1", days=2, price="400.00"), headers=admin_hdr)
    client.post("/api/events", json=_event_payload("LATE-1", days=12, price="1200.00"), headers=admin_hdr)
    assert len(client.get("/api/events/search", params={"min_price": "1000", "max_price": "1500"}, headers=user_hdr).json()) == 1
    assert len(client.get("/api/events/search", params={"start_date": (now + timedelta(days=10)).isoformat(), "end_date": (now + timedelta(days=15)).date().isoformat()}, headers=user_hdr).json()) == 1


def test_update_event_allows_self_code_and_rejects_conflicting_code(client, db_session):
    admin_hdr, _ = _headers(db_session)
    ev1_id = client.post("/api/events", json=_event_payload("CODE-1"), headers=admin_hdr).json()["id"]
    client.post("/api/events", json=_event_payload("CODE-2"), headers=admin_hdr)
    assert client.put(f"/api/events/{ev1_id}", json={"event_code": "CODE-2"}, headers=admin_hdr).status_code == 409
    updated = client.put(f"/api/events/{ev1_id}", json={"event_code": "code-1", "name": "Renamed", "category": "Theatre"}, headers=admin_hdr)
    assert updated.status_code == 200 and updated.json()["name"] == "Renamed" and updated.json()["category"] == "theatre"


def test_add_seats_is_admin_only_and_increments_availability(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    ev_id = client.post("/api/events", json=_event_payload("SEAT-1", seats_available=20), headers=admin_hdr).json()["id"]
    assert client.post(f"/api/events/{ev_id}/add-seats", json={"seats": 10}, headers=user_hdr).status_code == 403
    assert client.post(f"/api/events/{ev_id}/add-seats", json={"seats": 0}, headers=admin_hdr).status_code == 422
    added = client.post(f"/api/events/{ev_id}/add-seats", json={"seats": 30}, headers=admin_hdr)
    assert added.status_code == 200 and added.json()["seats_available"] == 50


def test_missing_event_returns_404_across_event_endpoints(client, db_session):
    admin_hdr, user_hdr = _headers(db_session)
    assert client.get("/api/events/999999", headers=user_hdr).status_code == 404
    assert client.put("/api/events/999999", json={"name": "Nope"}, headers=admin_hdr).status_code == 404
    assert client.post("/api/events/999999/add-seats", json={"seats": 5}, headers=admin_hdr).status_code == 404
    assert client.delete("/api/events/999999", headers=admin_hdr).status_code == 404
