from starlette.testclient import TestClient


def test_python_jinja2_pages_and_static_assets(client: TestClient):
    # Static CSS & minimal JS
    res_css = client.get("/css/styles.css")
    assert res_css.status_code == 200
    assert "--bg-body" in res_css.text

    res_js = client.get("/js/main.js")
    assert res_js.status_code == 200
    assert "sherlock-chart-canvas" in res_js.text

    # Unauthenticated landing & auth pages
    res_landing = client.get("/")
    assert res_landing.status_code == 200
    assert "SHERLOCK" in res_landing.text

    res_auth = client.get("/auth")
    assert res_auth.status_code == 200
    assert "Sign In to Workspace" in res_auth.text

    # Web form login sets HTTP-only session cookie
    login_resp = client.post(
        "/auth/login",
        data={"email": "admin@sherlock.ai", "password": "SherlockAdmin2026!"},
        follow_redirects=False,
    )
    assert login_resp.status_code == 303
    assert "sherlock_session" in login_resp.cookies

    # Verify all authenticated Python-rendered pages return 200
    for path, marker in [
        ("/dashboard", "Executive Investigation Overview"),
        ("/datasets", "Dataset Management"),
        ("/profiling", "Intelligent Data Profiling"),
        ("/ai-analyst", "AI Analyst Detective Workspace"),
        ("/sql-explorer", "Safe SQL Query Explorer"),
        ("/analytics", "Advanced Analytics"),
        ("/reports", "Executive Investigation Reports"),
        ("/conversations", "Investigation"),
        ("/settings", "System Settings"),
        ("/organization", "Workspaces"),
    ]:
        page = client.get(path)
        assert page.status_code == 200, f"Failed on {path}"
        assert marker in page.text, f"Missing marker '{marker}' on {path}"
