"""Automated API & security verification tests for CloudSentinel."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from fastapi.testclient import TestClient
from main import app


def run_tests() -> None:
    client = TestClient(app)

    # 1. Protected routes must reject unauthenticated requests
    for endpoint in [
        "/api/auth/me",
        "/api/overview",
        "/api/infrastructure",
        "/api/monitoring?range=24h",
        "/api/incidents",
        "/api/automation",
        "/api/reports",
    ]:
        res = client.get(endpoint)
        assert res.status_code == 401, f"Expected 401 on {endpoint}, got {res.status_code}"

    # 2. Invalid credentials & case-sensitivity must be rejected
    for bad_user, bad_pass in [("admin", "Hello@123"), ("Admin", "wrong"), ("other", "Hello@123")]:
        res = client.post("/api/auth/login", json={"username": bad_user, "password": bad_pass})
        assert res.status_code == 401, f"Expected 401 for {bad_user}, got {res.status_code}"

    # 3. Exact Admin credentials succeed and set HTTP-only session cookie
    login_res = client.post(
        "/api/auth/login",
        json={"username": "Admin", "password": "Hello@123", "remember_me": True},
    )
    assert login_res.status_code == 200, login_res.text
    assert login_res.json()["authenticated"] is True
    set_cookie = login_res.headers.get("set-cookie", "").lower()
    assert "cloudsentinel_session=" in set_cookie
    assert "httponly" in set_cookie

    # 4. Authenticated endpoints return 200
    for endpoint in [
        "/api/auth/me",
        "/api/overview",
        "/api/infrastructure",
        "/api/monitoring?range=24h",
        "/api/incidents",
        "/api/automation",
        "/api/reports",
        "/api/reports/export?format=csv",
    ]:
        res = client.get(endpoint)
        assert res.status_code == 200, f"Expected 200 on {endpoint}, got {res.status_code}"

    # 5. Incident acknowledge & automation execute
    ack_res = client.post("/api/incidents/INC-2048/acknowledge")
    assert ack_res.status_code == 200
    assert ack_res.json()["incident"]["status"] == "acknowledged"

    exec_res = client.post("/api/automation/execute", json={"workflow_id": "auto-health-sweep"})
    assert exec_res.status_code == 200
    assert exec_res.json()["run"]["status"] == "succeeded"

    # 6. Logout clears session
    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200
    me_after = client.get("/api/auth/me")
    assert me_after.status_code == 401

    print("ALL CLOUDSENTINEL API & SECURITY TESTS PASSED")


if __name__ == "__main__":
    run_tests()
