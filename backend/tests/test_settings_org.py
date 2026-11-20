import pytest
from starlette.testclient import TestClient

def get_admin_token(client: TestClient) -> str:
    res = client.post(
        "/api/v1/auth/login",
        data={"username": "admin@sherlock.ai", "password": "SherlockAdmin2026!"}
    )
    assert res.status_code == 200
    return res.json()["access_token"]

def test_system_settings_config(client: TestClient):
    admin_token = get_admin_token(client)

    # Test GET settings config
    response = client.get("/api/v1/settings/config")
    assert response.status_code == 200
    data = response.json()
    assert "project_name" in data
    assert "llm_provider" in data
    assert "max_query_rows" in data
    assert data["max_query_rows"] == 50000

    # Test POST settings update with admin token
    update_res = client.post(
        "/api/v1/settings/config",
        json={"llm_provider": "mock"},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert update_res.status_code == 200
    assert update_res.json()["llm_provider"] == "mock"
    assert update_res.json()["is_mock"] is True

def test_organization_endpoints(client: TestClient):
    admin_token = get_admin_token(client)
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Test GET organization details
    res_org = client.get("/api/v1/organization/", headers=headers)
    assert res_org.status_code == 200
    org_data = res_org.json()
    assert "name" in org_data
    assert org_data["user_count"] >= 1

    # Test GET members
    res_members = client.get("/api/v1/organization/members", headers=headers)
    assert res_members.status_code == 200
    members = res_members.json()
    assert len(members) >= 1
    assert any(m["email"] == "admin@sherlock.ai" for m in members)

    # Test GET workspaces
    res_ws = client.get("/api/v1/organization/workspaces", headers=headers)
    assert res_ws.status_code == 200

    # Test POST create workspace
    res_create_ws = client.post(
        "/api/v1/organization/workspaces",
        json={"name": "Q4 Financial Audit", "description": "Audit workspace"},
        headers=headers
    )
    assert res_create_ws.status_code == 200
    assert res_create_ws.json()["name"] == "Q4 Financial Audit"
