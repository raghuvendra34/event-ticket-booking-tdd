def test_register_login_and_fetch_current_user(client):
    res = client.post("/api/auth/register", json={
        "name": "Raghuvendra Kumar",
        "email": "raghu@example.com",
        "password": "Password123!",
    })
    assert res.status_code == 201
    assert res.json()["email"] == "raghu@example.com"
    assert res.json()["role"] == "USER"

    dup = client.post("/api/auth/register", json={
        "name": "Duplicate",
        "email": "raghu@example.com",
        "password": "Password123!",
    })
    assert dup.status_code == 409

    login = client.post("/api/auth/login", json={
        "email": "raghu@example.com",
        "password": "Password123!",
    })
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "raghu@example.com"


def test_rejects_invalid_credentials_and_missing_token(client):
    assert client.get("/api/auth/me").status_code == 401
    bad = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
    assert bad.status_code == 401
