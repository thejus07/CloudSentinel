"""CloudSentinel FastAPI Backend."""

from __future__ import annotations

import csv
import io
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from auth import (
    DEFAULT_SESSION_TTL_SECONDS,
    REMEMBER_ME_TTL_SECONDS,
    authenticate_admin,
    clear_session_cookie,
    create_session_token,
    require_admin,
    set_session_cookie,
)
from data_store import (
    AUTOMATION_HISTORY,
    AUTOMATION_WORKFLOWS,
    INCIDENTS,
    get_infrastructure_payload,
    get_monitoring_payload,
    get_overview_payload,
    get_reports_payload,
)

app = FastAPI(
    title="CloudSentinel SRE Platform API",
    version="1.0.0",
    description="Single-admin authenticated REST API for CloudSentinel reliability & self-healing.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=64)
    password: str = Field(..., min_length=1, max_length=128)
    remember_me: bool = False


class ResolveIncidentRequest(BaseModel):
    resolution_notes: str = Field(..., min_length=3, max_length=1000)
    post_incident_review: Optional[str] = Field(default=None, max_length=1000)


class ExecuteAutomationRequest(BaseModel):
    workflow_id: str = Field(..., min_length=1, max_length=100)


@app.get("/api/health")
def health_check() -> dict:
    return {"status": "ok", "service": "cloudsentinel-api"}


@app.post("/api/auth/login")
def login(payload: LoginRequest, response: Response) -> dict:
    if not authenticate_admin(payload.username, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator credentials. Please verify your username and password.",
        )

    ttl = REMEMBER_ME_TTL_SECONDS if payload.remember_me else DEFAULT_SESSION_TTL_SECONDS
    token = create_session_token(payload.username, ttl)
    set_session_cookie(response, token, payload.remember_me)
    return {
        "authenticated": True,
        "user": {
            "username": payload.username,
            "role": "Principal SRE",
        },
    }


@app.post("/api/auth/logout")
def logout(response: Response) -> dict:
    clear_session_cookie(response)
    return {"authenticated": False, "message": "Signed out cleanly."}


@app.get("/api/auth/me")
def current_admin(admin: dict = Depends(require_admin)) -> dict:
    return admin


@app.get("/api/overview")
def overview(_: dict = Depends(require_admin)) -> dict:
    return get_overview_payload()


@app.get("/api/infrastructure")
def infrastructure(_: dict = Depends(require_admin)) -> dict:
    return get_infrastructure_payload()


@app.get("/api/monitoring")
def monitoring(
    range: str = Query(default="24h", pattern="^(1h|6h|24h|7d)$"),
    _: dict = Depends(require_admin),
) -> dict:
    return get_monitoring_payload(range)


@app.get("/api/incidents")
def list_incidents(_: dict = Depends(require_admin)) -> dict:
    return {"dataSource": "sample", "incidents": INCIDENTS}


@app.post("/api/incidents/{incident_id}/acknowledge")
def acknowledge_incident(incident_id: str, _: dict = Depends(require_admin)) -> dict:
    for inc in INCIDENTS:
        if inc["id"] == incident_id:
            if inc["status"] == "resolved":
                raise HTTPException(status_code=400, detail="Incident is already resolved.")
            inc["status"] = "acknowledged"
            inc["acknowledgedAt"] = datetime.now(timezone.utc).isoformat()
            return {"incident": inc}
    raise HTTPException(status_code=404, detail="Incident not found.")


@app.post("/api/incidents/{incident_id}/resolve")
def resolve_incident(
    incident_id: str,
    body: ResolveIncidentRequest,
    _: dict = Depends(require_admin),
) -> dict:
    for inc in INCIDENTS:
        if inc["id"] == incident_id:
            now = datetime.now(timezone.utc).isoformat()
            inc["status"] = "resolved"
            inc["severity"] = "resolved"
            if not inc["acknowledgedAt"]:
                inc["acknowledgedAt"] = now
            inc["resolvedAt"] = now
            inc["resolutionNotes"] = body.resolution_notes.strip()
            if body.post_incident_review:
                inc["postIncidentReview"] = body.post_incident_review.strip()
            return {"incident": inc}
    raise HTTPException(status_code=404, detail="Incident not found.")


@app.get("/api/automation")
def list_automation(_: dict = Depends(require_admin)) -> dict:
    return {
        "dataSource": "sample",
        "workflows": AUTOMATION_WORKFLOWS,
        "history": AUTOMATION_HISTORY,
    }


@app.post("/api/automation/execute")
def execute_automation(body: ExecuteAutomationRequest, admin: dict = Depends(require_admin)) -> dict:
    workflow = next((w for w in AUTOMATION_WORKFLOWS if w["id"] == body.workflow_id), None)
    if not workflow:
        raise HTTPException(status_code=404, detail="Automation workflow not found.")

    now = datetime.now(timezone.utc).isoformat()
    workflow["lastRun"] = now
    run_entry = {
        "id": f"RUN-{905 + len(AUTOMATION_HISTORY)}",
        "workflowId": workflow["id"],
        "workflowName": workflow["name"],
        "triggeredBy": admin["username"],
        "target": workflow["target"],
        "status": "succeeded",
        "duration": "4.1s",
        "timestamp": now,
        "summary": f"Simulated execution completed cleanly on {workflow['target']}.",
    }
    AUTOMATION_HISTORY.insert(0, run_entry)
    return {"run": run_entry, "workflow": workflow}


@app.get("/api/reports")
def reports(_: dict = Depends(require_admin)) -> dict:
    return get_reports_payload()


@app.get("/api/reports/export")
def export_report(
    format: str = Query(default="csv", pattern="^(csv|json)$"),
    _: dict = Depends(require_admin),
):
    payload = get_reports_payload()
    if format == "json":
        return payload

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["SLO Name", "Current SLI", "Target SLO", "Error Budget Remaining (%)", "Status"])
    for item in payload["slos"]:
        writer.writerow([item["name"], item["sli"], item["target"], item["budgetRemaining"], item["status"]])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="cloudsentinel-slo-report.csv"'},
    )
