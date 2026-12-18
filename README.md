# PulseOps — Service Incident & Release Readiness Tracker (MERN)

**PulseOps** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) engineering tool that helps teams track microservices, manage production incidents through an audited lifecycle, and automatically determine whether each service is safe to deploy (`READY`, `CAUTION`, or `BLOCKED`).

---

## Practical Problem Solved
In fast-moving engineering teams, deployment readiness is often checked manually across chat threads and spreadsheets—resulting in releases shipping while critical `P1`/`P2` incidents are still active, or incidents being marked closed without documented root causes. PulseOps enforces:
- **Automatic Release Readiness Gates:** Any service with an active `Open` or `Investigating` `P1`/`P2` incident is automatically marked `BLOCKED`.
- **Enforced Incident Lifecycle & Auditability:** Incidents follow controlled transitions (`Open` → `Investigating` → `Mitigated` → `Resolved`), require a `resolutionNote` before closing, and maintain an immutable `timeline` of updates.
- **Safe Service Deletion Guard:** Prevents deleting services that still have active incidents unless `?force=true` is explicitly confirmed (`409 Conflict`).

---

## Core Features & User Workflows
- **Service Registry & Automatic Release Gate:** Register microservices by `environment` (`production`, `staging`, `development`) and `criticality` (`tier-1`–`tier-3`). Readiness (`READY`, `CAUTION`, `BLOCKED`) is computed dynamically from active `P1`–`P4` incidents.
- **Incident Logging & Enforced Lifecycle:** Log incidents linked to a service via MongoDB `ObjectId`, transition through `Open → Investigating → Mitigated → Resolved`, and enforce a mandatory `resolutionNote` before closing.
- **Audit Timeline:** Every status change and manual investigation update appends a timestamped entry to the incident’s `timeline[]`.
- **Search & Multi-Criteria Filtering:** Search services by name or owner team (`GET /api/services?search=`), filter by environment, and filter incidents by keyword, severity, or status—protected by regex sanitization (`escapeRegex`).
- **Real-Time Metrics Dashboard:** Displays live counts for Total Services, Release Ready, Blocked Services, Open `P1`/`P2`, and Resolved Incidents alongside API/MongoDB health.

---

## Technologies Used
- **MongoDB + Mongoose (`^8.10.0`)** — Relational schemas (`Service` ↔ `Incident` via `ObjectId` ref), unique compound indexes, embedded `timeline` audit log
- **Express.js (`^4.21.2`) + Node.js (`v26.15.0`)** — RESTful API, centralized `errorHandler`, `validateObjectId` middleware, built-in `node --test` test suite
- **React (`^19.0.0`) + Vite (`^6.0.11`)** — Component-based dashboard with live readiness badges, multi-criteria filtering, inline status transitions, and structured error display

---

## Architecture & Project Structure

```text
pulseops/
├── backend/
│   ├── src/
│   │   ├── config/db.js               # Mongoose connection setup
│   │   ├── models/
│   │   │   ├── Service.js             # Service schema + (name, environment) unique index
│   │   │   └── Incident.js            # Incident schema + embedded timeline entries
│   │   ├── utils/readiness.js         # Pure readiness & transition rules
│   │   ├── middleware/
│   │   │   ├── errorHandler.js        # AppError, asyncHandler, Cast/Validation/11000 mapping
│   │   │   └── validate.js            # ObjectId guard & mass-assignment filter
│   │   ├── controllers/               # serviceController, incidentController, dashboardController
│   │   ├── routes/                    # /api/services, /api/incidents, /api/dashboard
│   │   ├── app.js                     # Express app factory (imported by server & tests)
│   │   ├── server.js                  # Connects MongoDB & starts HTTP server
│   │   └── seed.js                    # Sample DevOps services & incidents seeder
│   └── tests/
│       ├── readiness.test.js          # Unit tests for readiness & transition business rules
│       └── api.test.js                # HTTP integration tests for validation & error responses
└── frontend/
    └── src/
        ├── api/client.js              # Fetch wrapper with structured server error parsing
        ├── components/                # StatCards, ServicePanel, IncidentPanel
        └── App.jsx                    # Dashboard orchestration & state refresh
```

---

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | API & MongoDB connection state check |
| `GET` | `/api/dashboard` | Aggregated service readiness & incident metrics |
| `GET` | `/api/services` | List services with computed `readiness` (`?environment=&search=`) |
| `POST` | `/api/services` | Register a new service (`201`, `400` validation, `409` duplicate) |
| `PATCH` | `/api/services/:id` | Update service metadata |
| `DELETE` | `/api/services/:id` | Delete service (`409` if active incidents exist unless `?force=true`) |
| `GET` | `/api/incidents` | Filterable list of incidents (`?status=&severity=&serviceId=&search=`) |
| `POST` | `/api/incidents` | Log incident on an existing service (`404` if service missing) |
| `PATCH` | `/api/incidents/:id` | Update fields or transition status (requires `resolutionNote` to resolve) |
| `POST` | `/api/incidents/:id/notes` | Append a timeline investigation note |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

---

## Setup & Installation Instructions

### 1. Prerequisites
- Node.js `v20+` (developed on `v26.15.0`)
- MongoDB Atlas free cluster (or local MongoDB server)

### 2. Backend Setup
```powershell
cd backend
npm install
copy .env.example .env
# Edit backend/.env and paste your MONGODB_URI
npm run seed   # Optional: populate 3 sample services & 3 incidents
npm run dev    # Starts API on http://localhost:5000
```
*(Note: On Windows PowerShell, run `npm.cmd` in place of `npm` if `.ps1` script execution is restricted.)*

### 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev    # Starts React app on http://localhost:5173 (proxies /api -> :5000)
```

### 4. Running Automated Backend Tests
```powershell
cd backend
npm test
```

---

## Screenshots

### Services & Release Readiness Dashboard
![PulseOps Services and Release Readiness Dashboard](docs/screenshots/dashboard.png)

### Incidents & Triage Lifecycle
![PulseOps Incidents and Triage Lifecycle](docs/screenshots/incidents.jpg)

---

## Known Limitations
- Single-workspace scope without user authentication/RBAC (focused on core operational workflow and API reliability; `reportedBy` is entered per incident).
- Automated API integration tests currently validate HTTP routing, ObjectId guards, and request validation without a live MongoDB Atlas test database; full CRUD persistence is verified manually against MongoDB Atlas.

---

## AI Development Experience — Code0 (`frigga.code0`)
During development in VS Code (`CodeZero AI IDE v2.1.4` with `OpenRouter / Auto (free)`), I used Code0 across four real engineering activities and independently verified every output against the source code and tests:

1. **Architecture & Release Readiness Flow Understanding (`Chat`):**
   - *How Code0 helped:* Traced how `computeServiceReadiness` in `backend/src/utils/readiness.js` evaluates active vs. `P1`/`P2` blocking incidents, how `serviceController.js` enriches services dynamically on every request, and how `ServicePanel.jsx` renders status badges and reasons.
   - *Independent verification & outcome:* Verified every rule in `readiness.js` and caught a subtle inaccuracy in CodeZero's summary—CodeZero stated `listServices` groups incidents by service `name`, whereas `backend/src/controllers/serviceController.js` actually keys the map by `String(inc.service)` (`ObjectId`) so same-named services across `staging` and `production` never collide.

2. **Cross-File Validation & Error Handling Trace (`Chat`):**
   - *How Code0 helped:* Mapped the error path for malformed IDs (`PATCH /api/services/abc123`) and missing `resolutionNote` when closing incidents.
   - *Independent verification & outcome:* Cross-checked against `backend/src/middleware/validate.js`, `errorHandler.js`, and `tests/api.test.js`. Verified that `validateObjectId` raises `AppError` (returning `400` without `CastError`'s `details: {}` object), and confirmed `Incident.findById()` queries MongoDB first before `validateStatusTransition` guards `incident.save()`.

3. **Feature Planning & Approval (`asks first` Mode + `Tasks`):**
   - *How Code0 helped:* Requested a plan to add a service search input in `ServicePanel.jsx` wired to the existing `GET /api/services?search=` backend endpoint.
   - *Independent verification & outcome:* Caught two issues in CodeZero's initial plan (a duplicate `<input>` proposed in `App.jsx` and redundant client-side `.filter()`), sent review feedback so CodeZero revised and submitted the plan (`1` phase, `2` tasks in `Tasks`), and observed CodeZero's task runner misinterpreting the `frontend/` subfolder path as an uncloned repository. Completed the implementation directly, also adding a dedicated `allServices` list in `App.jsx` so filtering services never hides targets in the Incident creation dropdown.

4. **Search Edge-Case Hardening & Automated Verification (`node --test` + `vite build`):**
   - *How Code0 helped / What was verified:* Reviewed query filtering in `serviceController.js` and `incidentController.js`, added shared `escapeRegex()` sanitization in `backend/src/middleware/validate.js` so regex characters like `[` or `.` in search queries cannot break MongoDB `$regex`, added unit coverage in `backend/tests/readiness.test.js`, and verified all automated tests pass and the Vite production bundle builds cleanly.
