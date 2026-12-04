"""Telemetry, incident, automation, and SLO data store for CloudSentinel.

All sample/simulated telemetry is explicitly tagged with `dataSource: "sample"`
so the frontend never presents mock metrics as live AWS infrastructure data.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List


def _iso_ago(minutes: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(minutes=minutes)).isoformat()


INCIDENTS: List[Dict[str, Any]] = [
    {
        "id": "INC-2048",
        "title": "API Gateway p99 Latency Spike in us-east-1",
        "service": "api-gateway-edge",
        "severity": "critical",
        "status": "active",
        "detectedAt": _iso_ago(18),
        "acknowledgedAt": None,
        "resolvedAt": None,
        "rootCause": "Upstream connection pool saturation on checkout-service pods following traffic burst (+185% req/s).",
        "resolutionNotes": "",
        "postIncidentReview": "Pending resolution. Auto-scaling policy evaluation scheduled.",
        "impact": "1.8% of checkout requests exceeding 800ms SLA threshold.",
    },
    {
        "id": "INC-2047",
        "title": "PostgreSQL Read Replica Replication Lag > 450ms",
        "service": "rds-prod-replica-02",
        "severity": "warning",
        "status": "acknowledged",
        "detectedAt": _iso_ago(64),
        "acknowledgedAt": _iso_ago(52),
        "resolvedAt": None,
        "rootCause": "Long-running analytical query on reporting worker holding WAL replay lock.",
        "resolutionNotes": "Read traffic shifted 70% to replica-01 while vacuum completes.",
        "postIncidentReview": "Add statement_timeout guard for reporting queries.",
        "impact": "Elevated read latency for analytics endpoints.",
    },
    {
        "id": "INC-2046",
        "title": "Kubernetes Worker Node Memory Pressure (ip-10-0-14-88)",
        "service": "eks-node-group-core",
        "severity": "warning",
        "status": "resolved",
        "detectedAt": _iso_ago(310),
        "acknowledgedAt": _iso_ago(302),
        "resolvedAt": _iso_ago(275),
        "rootCause": "Unbounded log buffer cache in telemetry-sidecar DaemonSet v2.4.1.",
        "resolutionNotes": "Rolled back DaemonSet to v2.4.0 and enforced 512Mi memory limit.",
        "postIncidentReview": "Completed: added cgroup memory alert at 80% threshold.",
        "impact": "2 non-critical pods evicted and rescheduled cleanly.",
    },
    {
        "id": "INC-2045",
        "title": "TLS Certificate Renewal Webhook Timeout",
        "service": "cert-manager-webhook",
        "severity": "resolved",
        "status": "resolved",
        "detectedAt": _iso_ago(890),
        "acknowledgedAt": _iso_ago(884),
        "resolvedAt": _iso_ago(860),
        "rootCause": "Transient DNS lookup timeout to ACME validation endpoint.",
        "resolutionNotes": "CoreDNS cache tuned; automated retry succeeded on attempt 2.",
        "postIncidentReview": "Completed: no customer traffic impacted.",
        "impact": "Zero downtime; certificate renewed 14 days before expiry.",
    },
]

AUTOMATION_WORKFLOWS: List[Dict[str, Any]] = [
    {
        "id": "auto-health-sweep",
        "name": "Full Cluster Health Check Sweep",
        "category": "Health Check",
        "target": "eks-prod-us-east-1 (all namespaces)",
        "description": "Probes HTTP /healthz, readiness gates, and RDS connection pools across core services.",
        "impactLevel": "safe",
        "lastRun": _iso_ago(12),
        "status": "ready",
    },
    {
        "id": "auto-pod-restart",
        "name": "Rolling Restart Unhealthy Pods",
        "category": "Kubernetes Recovery",
        "target": "checkout-service (production)",
        "description": "Performs a zero-downtime rolling restart of pods with high p99 latency or failed liveness probes.",
        "impactLevel": "elevated",
        "lastRun": _iso_ago(145),
        "status": "ready",
    },
    {
        "id": "auto-cpu-scale",
        "name": "CPU Threshold Auto-Scale (+2 Replicas)",
        "category": "Compute Scaling",
        "target": "api-gateway-edge HPA",
        "description": "Triggers horizontal pod autoscaler floor bump when CPU exceeds 78% for 3 consecutive minutes.",
        "impactLevel": "elevated",
        "lastRun": _iso_ago(420),
        "status": "ready",
    },
    {
        "id": "auto-db-pool-flush",
        "name": "Flush Idle PostgreSQL Connections",
        "category": "Service Recovery",
        "target": "pgbouncer-prod-01",
        "description": "Terminates idle-in-transaction sessions older than 90s to relieve connection pool pressure.",
        "impactLevel": "elevated",
        "lastRun": _iso_ago(610),
        "status": "ready",
    },
]

AUTOMATION_HISTORY: List[Dict[str, Any]] = [
    {
        "id": "RUN-904",
        "workflowId": "auto-health-sweep",
        "workflowName": "Full Cluster Health Check Sweep",
        "triggeredBy": "Admin (Scheduled)",
        "target": "eks-prod-us-east-1",
        "status": "succeeded",
        "duration": "3.4s",
        "timestamp": _iso_ago(12),
        "summary": "18/18 endpoints healthy; 1 warning on rds-prod-replica-02 lag.",
    },
    {
        "id": "RUN-903",
        "workflowId": "auto-pod-restart",
        "workflowName": "Rolling Restart Unhealthy Pods",
        "triggeredBy": "Admin",
        "target": "telemetry-sidecar",
        "status": "succeeded",
        "duration": "18.2s",
        "timestamp": _iso_ago(280),
        "summary": "Rolled 4 pods cleanly with zero dropped connections.",
    },
    {
        "id": "RUN-902",
        "workflowId": "auto-cpu-scale",
        "workflowName": "CPU Threshold Auto-Scale (+2 Replicas)",
        "triggeredBy": "CloudSentinel Self-Heal",
        "target": "api-gateway-edge HPA",
        "status": "succeeded",
        "duration": "11.6s",
        "timestamp": _iso_ago(420),
        "summary": "Scaled replicas 6 -> 8 after CPU reached 82.4%.",
    },
]


def get_overview_payload() -> Dict[str, Any]:
    active_count = sum(1 for inc in INCIDENTS if inc["status"] != "resolved")
    return {
        "dataSource": "sample",
        "dataSourceLabel": "Simulated Telemetry · Demo Environment",
        "cluster": "aws-us-east-1 · eks-prod-01",
        "kpis": {
            "infrastructureHealth": 98.4,
            "applicationAvailability": 99.97,
            "activeIncidents": active_count,
            "avgResponseTimeMs": 42,
            "cpuUtilization": 36.8,
            "memoryUtilization": 64.2,
        },
        "trafficSeries": [
            {"time": "00:00", "http": 12400, "https": 24800, "api": 16200},
            {"time": "04:00", "http": 14100, "https": 28400, "api": 19500},
            {"time": "08:00", "http": 18900, "https": 34200, "api": 24800},
            {"time": "12:00", "http": 22400, "https": 41900, "api": 31200},
            {"time": "16:00", "http": 20800, "https": 39400, "api": 28900},
            {"time": "20:00", "http": 24600, "https": 44800, "api": 33400},
            {"time": "Now", "http": 26100, "https": 47200, "api": 35900},
        ],
        "requestDistribution": [
            {"code": "2xx Success", "percentage": 78, "count": 936000, "color": "#34D399"},
            {"code": "3xx Redirect", "percentage": 12, "count": 144000, "color": "#648CFF"},
            {"code": "4xx Client", "percentage": 7, "count": 84000, "color": "#FBBF24"},
            {"code": "5xx Server", "percentage": 3, "count": 36000, "color": "#F87171"},
        ],
        "services": [
            {
                "name": "PostgreSQL RDS",
                "version": "16.4",
                "status": "active",
                "metrics": [
                    {"label": "Connections", "value": "142 / 200"},
                    {"label": "Queries/s", "value": "1,247"},
                    {"label": "Replica Lag", "value": "460ms"},
                    {"label": "Storage", "value": "24.7 GB"},
                ],
                "sparkline": [32, 38, 35, 44, 41, 49, 43],
            },
            {
                "name": "FastAPI Core",
                "version": "0.115",
                "status": "active",
                "metrics": [
                    {"label": "Workers", "value": "16 / 24"},
                    {"label": "Req/s", "value": "2,340"},
                    {"label": "Avg Resp", "value": "42ms"},
                    {"label": "Memory", "value": "1.8 GB"},
                ],
                "sparkline": [45, 52, 48, 61, 58, 64, 59],
            },
            {
                "name": "Kubernetes Ingress",
                "version": "v1.31",
                "status": "active",
                "metrics": [
                    {"label": "Pods Ready", "value": "18 / 18"},
                    {"label": "Throughput", "value": "1.8 Gbps"},
                    {"label": "TLS Handshake", "value": "9ms"},
                    {"label": "Error Rate", "value": "0.12%"},
                ],
                "sparkline": [28, 31, 34, 30, 36, 33, 35],
            },
            {
                "name": "Prometheus & CW",
                "version": "v2.54",
                "status": "active",
                "metrics": [
                    {"label": "Scrape Targets", "value": "48 / 48"},
                    {"label": "Samples/s", "value": "84.2k"},
                    {"label": "Rule Eval", "value": "14ms"},
                    {"label": "Retention", "value": "30d"},
                ],
                "sparkline": [60, 62, 61, 65, 63, 66, 64],
            },
        ],
    }


def get_infrastructure_payload() -> Dict[str, Any]:
    return {
        "dataSource": "sample",
        "ec2Instances": [
            {
                "id": "i-0a94f821c3e10b",
                "name": "prod-api-gateway-01",
                "type": "c6i.2xlarge",
                "az": "us-east-1a",
                "status": "healthy",
                "cpu": 42,
                "memory": 61,
                "networkMbps": 680,
                "uptime": "48d 14h",
            },
            {
                "id": "i-0b31e779a2d44c",
                "name": "prod-api-gateway-02",
                "type": "c6i.2xlarge",
                "az": "us-east-1b",
                "status": "healthy",
                "cpu": 38,
                "memory": 58,
                "networkMbps": 615,
                "uptime": "48d 14h",
            },
            {
                "id": "i-0f82d1109c771a",
                "name": "prod-worker-compute-01",
                "type": "m6i.xlarge",
                "az": "us-east-1a",
                "status": "warning",
                "cpu": 79,
                "memory": 76,
                "networkMbps": 420,
                "uptime": "21d 06h",
            },
            {
                "id": "i-0d55a4408b219f",
                "name": "prod-observability-01",
                "type": "r6i.large",
                "az": "us-east-1c",
                "status": "healthy",
                "cpu": 29,
                "memory": 68,
                "networkMbps": 310,
                "uptime": "62d 03h",
            },
        ],
        "databases": [
            {
                "name": "rds-prod-primary-01",
                "engine": "PostgreSQL 16.4",
                "status": "connected",
                "latencyMs": 3.2,
                "connections": "142 / 200",
                "storageUsedPct": 41,
            },
            {
                "name": "rds-prod-replica-02",
                "engine": "PostgreSQL 16.4",
                "status": "degraded",
                "latencyMs": 18.7,
                "connections": "88 / 200",
                "storageUsedPct": 41,
            },
            {
                "name": "elasticache-session-01",
                "engine": "Redis 7.2",
                "status": "connected",
                "latencyMs": 0.8,
                "connections": "312 / 1000",
                "storageUsedPct": 24,
            },
        ],
        "kubernetesPods": [
            {"name": "api-gateway-edge-7f9b8c-x2k9p", "namespace": "production", "status": "Running", "restarts": 0, "cpu": "310m", "memory": "412Mi"},
            {"name": "checkout-service-5d4c9a-m9l2q", "namespace": "production", "status": "Degraded", "restarts": 2, "cpu": "780m", "memory": "910Mi"},
            {"name": "auth-session-svc-6c8b7f-p4w1z", "namespace": "production", "status": "Running", "restarts": 0, "cpu": "145m", "memory": "256Mi"},
            {"name": "prometheus-server-0", "namespace": "monitoring", "status": "Running", "restarts": 0, "cpu": "420m", "memory": "1.4Gi"},
            {"name": "grafana-dashboard-8a7c6d-k3n8v", "namespace": "monitoring", "status": "Running", "restarts": 0, "cpu": "110m", "memory": "320Mi"},
            {"name": "otel-collector-daemon-9r5t2", "namespace": "monitoring", "status": "Running", "restarts": 1, "cpu": "230m", "memory": "390Mi"},
        ],
        "networkTrafficSeries": [
            {"time": "08:00", "inbound": 840, "outbound": 1220},
            {"time": "10:00", "inbound": 960, "outbound": 1390},
            {"time": "12:00", "inbound": 1180, "outbound": 1680},
            {"time": "14:00", "inbound": 1120, "outbound": 1590},
            {"time": "16:00", "inbound": 1340, "outbound": 1820},
            {"time": "18:00", "inbound": 1290, "outbound": 1760},
        ],
    }


def get_monitoring_payload(time_range: str = "24h") -> Dict[str, Any]:
    multiplier = {"1h": 0.85, "6h": 0.95, "24h": 1.0, "7d": 1.12}.get(time_range, 1.0)
    labels = {
        "1h": ["-50m", "-40m", "-30m", "-20m", "-10m", "Now"],
        "6h": ["-5h", "-4h", "-3h", "-2h", "-1h", "Now"],
        "24h": ["00:00", "04:00", "08:00", "12:00", "16:00", "Now"],
        "7d": ["Mon", "Tue", "Wed", "Thu", "Fri", "Today"],
    }.get(time_range, ["00:00", "04:00", "08:00", "12:00", "16:00", "Now"])

    base_cpu = [28, 34, 41, 52, 46, 37]
    base_mem = [58, 60, 63, 67, 65, 64]
    base_rps = [1420, 1680, 2150, 2640, 2410, 2580]
    base_err = [0.08, 0.11, 0.14, 0.34, 0.19, 0.12]
    base_p95 = [38, 42, 49, 76, 54, 44]

    metrics = []
    for idx, label in enumerate(labels):
        metrics.append(
            {
                "time": label,
                "cpu": round(min(96, base_cpu[idx] * multiplier), 1),
                "memory": round(min(95, base_mem[idx] * (0.98 + (multiplier - 1) * 0.2)), 1),
                "rps": int(base_rps[idx] * multiplier),
                "errorRate": round(base_err[idx] * multiplier, 2),
                "p50Ms": int(base_p95[idx] * 0.55),
                "p95Ms": int(base_p95[idx] * multiplier),
                "p99Ms": int(base_p95[idx] * 1.65 * multiplier),
            }
        )

    return {
        "dataSource": "sample",
        "range": time_range,
        "metrics": metrics,
        "httpCodes": [
            {"code": "200 OK", "count": 884200, "pct": 73.7},
            {"code": "201 Created", "count": 51800, "pct": 4.3},
            {"code": "304 Not Modified", "count": 144000, "pct": 12.0},
            {"code": "401/403 Auth", "count": 52400, "pct": 4.4},
            {"code": "429 Rate Limit", "count": 31600, "pct": 2.6},
            {"code": "502/504 Gateway", "count": 36000, "pct": 3.0},
        ],
        "logs": [
            {"id": "log-1", "ts": _iso_ago(2), "level": "ERROR", "service": "checkout-service", "message": "upstream connect timeout after 800ms to pg-pool-01:6432"},
            {"id": "log-2", "ts": _iso_ago(5), "level": "WARN", "service": "rds-prod-replica-02", "message": "replication lag exceeded 450ms threshold (current: 462ms)"},
            {"id": "log-3", "ts": _iso_ago(9), "level": "INFO", "service": "api-gateway-edge", "message": "HPA scaled replica set from 6 to 8 pods cleanly"},
            {"id": "log-4", "ts": _iso_ago(14), "level": "INFO", "service": "auth-session-svc", "message": "Admin session validated via HMAC-SHA256 HTTP-only cookie"},
            {"id": "log-5", "ts": _iso_ago(21), "level": "WARN", "service": "prod-worker-compute-01", "message": "CPU sustained above 75% for 3m window"},
            {"id": "log-6", "ts": _iso_ago(33), "level": "INFO", "service": "prometheus-server", "message": "Scrape cycle completed: 48/48 targets healthy in 142ms"},
        ],
        "alerts": [
            {"id": "ALT-401", "rule": "HighP99Latency", "severity": "critical", "state": "firing", "triggeredAt": _iso_ago(18), "target": "checkout-service"},
            {"id": "ALT-400", "rule": "RDSReplicationLag", "severity": "warning", "state": "firing", "triggeredAt": _iso_ago(64), "target": "rds-prod-replica-02"},
            {"id": "ALT-399", "rule": "NodeMemoryPressure", "severity": "warning", "state": "resolved", "triggeredAt": _iso_ago(310), "target": "ip-10-0-14-88"},
        ],
    }


def get_reports_payload() -> Dict[str, Any]:
    return {
        "dataSource": "sample",
        "period": "Last 30 Days",
        "summary": {
            "availabilityPct": 99.97,
            "sloTargetPct": 99.95,
            "errorBudgetRemainingPct": 68.4,
            "mttrMinutes": 14.2,
            "incidentCount30d": 7,
        },
        "slos": [
            {"name": "API Availability", "sli": "99.97%", "target": "99.95%", "budgetRemaining": 68, "status": "healthy"},
            {"name": "Checkout p95 Latency < 120ms", "sli": "99.42%", "target": "99.00%", "budgetRemaining": 58, "status": "healthy"},
            {"name": "Auth Endpoint Success Rate", "sli": "99.99%", "target": "99.95%", "budgetRemaining": 92, "status": "healthy"},
            {"name": "Database Read Availability", "sli": "99.89%", "target": "99.90%", "budgetRemaining": 24, "status": "at_risk"},
        ],
        "trends": [
            {"week": "W1", "availability": 99.99, "mttr": 9.5, "incidents": 1},
            {"week": "W2", "availability": 99.96, "mttr": 16.0, "incidents": 2},
            {"week": "W3", "availability": 99.98, "mttr": 12.4, "incidents": 1},
            {"week": "W4", "availability": 99.95, "mttr": 18.8, "incidents": 3},
        ],
    }
