from starlette.testclient import TestClient


def test_pure_html_css_js_frontend_serving(client: TestClient):
    res_index = client.get("/")
    assert res_index.status_code == 200
    assert "SHERLOCK AI" in res_index.text
    assert "/css/styles.css" in res_index.text
    assert "/js/app.js" in res_index.text

    res_css = client.get("/css/styles.css")
    assert res_css.status_code == 200
    assert "--bg-body" in res_css.text

    res_js = client.get("/js/app.js")
    assert res_js.status_code == 200
    assert "renderLandingPage" in res_js.text

    res_api_module = client.get("/js/api.js")
    assert res_api_module.status_code == 200
    assert "apiClient" in res_api_module.text
