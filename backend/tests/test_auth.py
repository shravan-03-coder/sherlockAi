import pytest

def test_health_check(client):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "version" in data

def test_user_registration_and_login(client):
    # Register new user
    register_payload = {
        "email": "analyst_test@example.com",
        "password": "SecurePassword123!",
        "full_name": "Test Analyst",
        "organization_name": "Acme Test Corp",
        "role": "analyst"
    }
    reg_res = client.post("/api/v1/auth/register", json=register_payload)
    assert reg_res.status_code == 200
    reg_data = reg_res.json()
    assert "access_token" in reg_data
    assert reg_data["user"]["email"] == "analyst_test@example.com"
    token = reg_data["access_token"]

    # Login with same credentials
    login_res = client.post(
        "/api/v1/auth/login",
        data={"username": "analyst_test@example.com", "password": "SecurePassword123!"}
    )
    assert login_res.status_code == 200
    login_data = login_res.json()
    assert "access_token" in login_data

    # Profile lookup with token
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "analyst_test@example.com"
    assert me_data["role"] == "analyst"
