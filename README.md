# CloudSentinel — SRE Reliability & Self-Healing Platform

CloudSentinel is a responsive, Apple-inspired Cloud-Native SRE Dashboard built with **React + TypeScript + Tailwind CSS + Framer Motion + Recharts** and a **Python FastAPI** backend.

## Key Features

- **Exclusive Single-Admin Authentication**:
  - Server-side PBKDF2-HMAC-SHA256 password verification (`backend/auth.py`).
  - HMAC-SHA256 signed HTTP-only session cookies (`cloudsentinel_session`).
  - Zero public registration, social login, guest login, or passwordless flows.
  - Development bootstrap account: `Admin` / `Hello@123` (never embedded in frontend code).
- **Overview Dashboard**: 6 animated KPI cards, Traffic Overview area chart, Request Distribution donut chart, and Runtime & Platform Services strip, with explicit **Sample Telemetry** labeling.
- **Infrastructure Monitoring**: AWS EC2 instances, RDS/Redis connectivity, network throughput, and Kubernetes pod status.
- **Observability Center**: Time-range filtering (`1h`, `6h`, `24h`, `7d`), CPU/Memory, Request & Error rates, p50/p95/p99 latency, HTTP response codes, Logs Explorer, and Alert History.
- **Incident Management**: Severity badges (Critical, Warning, Resolved), Acknowledge & Resolve workflows with resolution notes and post-incident review.
- **Automation Center**: Self-healing workflows with confirmation dialogs before infrastructure-changing actions and execution history.
- **SLO & Reliability Reports**: SLIs, SLOs, error budget tracking, MTTR & incident trends, plus CSV/JSON export.
- **Responsive Dark & Light Mode**: Desktop collapsible sidebar + top nav, and iPhone-style bottom navigation on mobile.

## Local Development

### 1. Start the FastAPI Backend
```powershell
cd backend
uvicorn main:app --reload --port 8000
```

### 2. Start the React Frontend
```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` to `http://127.0.0.1:8000` so HTTP-only cookies work on the same origin.

### 3. Run Verification Tests
```powershell
python backend/test_api.py
npm.cmd run build --prefix frontend
```
