# CareWard — Patient Admission Management App

A full-stack **Patient Admission Management App** built for hospital staff to admit, search, filter, update, discharge, and delete patient records with persistent storage and strict frontend + backend validation.

---

## Live Demo

- **Live App URL:** `https://patient-admission-management-app-ub.vercel.app/` *(Deploy using the included [render.yaml](render.yaml) or [Dockerfile](Dockerfile), then update this link before submitting.)*
- **API Documentation (Swagger UI):** `https://patient-admission-management-app-ub.vercel.app/`

---

## Tech Stack

- **Frontend:** React.js (React 18 + Vite, custom responsive CSS)
- **Backend:** Python 3.12 + FastAPI + Pydantic v2 + Uvicorn
- **Database:** SQLAlchemy ORM with SQLite (`backend/data/patients.db`) for local persistence and PostgreSQL (`DATABASE_URL`) support for cloud deployments — all patient changes remain saved across server restarts.

---

## Features

- **Add Patient:** Modal form with real-time and submit-time validation for Name, Age, Gender, Ward, Department, Doctor, Admission Date, and Status.
- **View All Patients:** Responsive directory showing patient ID, Name, Age, Gender, Ward, Department, Attending Doctor, Admission Date, and live Status badge (`Admitted` / `Discharged`), plus hospital census counters.
- **Multi-Criteria Filtering:** Filter simultaneously by **Ward**, **Department**, **Doctor**, and **Status**, with one-click reset.
- **Search by Name:** Case-insensitive server-backed patient search.
- **Edit Patient:** Update any patient field with full frontend and backend validation.
- **Mark as Discharged:** One-click discharge action button on admitted patients that updates database status and census counters immediately.
- **Delete Patient (with Confirmation):** Explicit confirmation dialog showing patient details before permanent removal.
- **Responsive Design:** Data table layout on Desktop (`>= 1024px`), 2-column card grid on Tablet (`768px–1023px`), and 1-column touch-friendly cards on Mobile (`< 768px`).

---

## Validation Rules (Frontend & Backend)

Every rule is enforced both in the React UI (`frontend/src/utils/validation.js`) and in FastAPI/Pydantic (`backend/app/schemas.py`), returning HTTP `400` with clear field-level messages on invalid API payloads:

| Field | Validation Rule |
| --- | --- |
| **Name** | Required, letters and spaces only (no digits or special characters) |
| **Age** | Required, whole number between `0` and `120` |
| **Gender** | Required, must be selected from allowed list (`Male`, `Female`, `Other`) |
| **Ward** | Required, must be selected from allowed list |
| **Department** | Required, must be selected from allowed list |
| **Doctor** | Required, must be selected from allowed list |
| **Admission Date** | Required, valid calendar date (`YYYY-MM-DD`), cannot be a future date |
| **Status** | Required, `Admitted` or `Discharged` |

---

## Screenshots

### Desktop Dashboard
![Desktop Dashboard](docs/screenshots/desktop-dashboard.png)

### Admit / Edit Patient Modal
![Admit Patient Modal](docs/screenshots/add-patient-modal.png)

### Tablet View (`820px`)
![Tablet View](docs/screenshots/tablet-view.png)

### Mobile View (`390px`)
![Mobile View](docs/screenshots/mobile-view.png)

---

## Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI app, CORS, HTTP 400 validation handler, SPA serving
│   │   ├── database.py     # SQLAlchemy engine & SQLite/PostgreSQL session configuration
│   │   ├── models.py       # Patient & AppMeta ORM models
│   │   ├── schemas.py      # Pydantic schemas, dropdown lists, strict validators
│   │   ├── crud.py         # Queries, filtering, one-time initial sample seeding
│   │   └── routes.py       # REST API endpoints (/api/patients, /api/options, /api/health)
│   ├── tests/
│   │   └── test_patients.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/patients.js
│   │   ├── components/     # Header, StatsBar, FilterBar, PatientTable, Modals, Toast
│   │   ├── constants/options.js
│   │   ├── utils/validation.js
│   │   ├── styles/app.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tests/
│   │   └── validation.test.mjs
│   ├── package.json
│   └── vite.config.js
├── docs/screenshots/
├── Dockerfile
├── render.yaml
└── README.md
```

---

## Steps to Run Locally

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm

### 1. Start the Backend (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API base URL: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- SQLite database file is persisted at `backend/data/patients.db` (sample records are seeded once on first boot; edits and deletions stay saved across server restarts).

### 2. Start the Frontend (React + Vite)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

- Open `http://localhost:5173` in your browser (Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`).

---

## Running Tests

### Backend Tests (`unittest` + FastAPI `TestClient`)

```bash
python -m unittest discover -s backend/tests -v
```

### Frontend Validation Tests (`node --test`)

```bash
cd frontend
npm test
```

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health & database connectivity check |
| `GET` | `/api/options` | Allowed Gender, Ward, Department, Doctor, Status lists |
| `GET` | `/api/patients` | List patients (optional query params: `search`, `ward`, `department`, `doctor`, `status`) |
| `GET` | `/api/patients/{id}` | Get a single patient record |
| `POST` | `/api/patients` | Admit a new patient (returns `201`, or `400` with field errors) |
| `PUT` | `/api/patients/{id}` | Update a patient record |
| `PATCH` | `/api/patients/{id}/discharge` | Mark a patient as `Discharged` |
| `DELETE` | `/api/patients/{id}` | Permanently delete a patient record |

---

## Deployment Guide (Free Live Hosting)

### Option A: Single-Click Blueprint on Render (Recommended — includes PostgreSQL)
1. Push this repository to a **public GitHub repository** (ensure no `.env` or `.db` files are committed).
2. In [Render](https://render.com), click **New → Blueprint** and select your repository.
3. Render reads [render.yaml](render.yaml), builds the Docker image ([Dockerfile](Dockerfile)) containing both React and FastAPI, provisions the managed PostgreSQL database (`careward-db`), and connects them automatically via `DATABASE_URL`.
4. Copy the resulting `https://*.onrender.com` URL into the **Live Demo** section at the top of this README.

### Option B: Split Hosting (Vercel Frontend + Render Backend)
1. Deploy `backend/` as a Python Web Service on Render (`pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`) with `DATABASE_URL` connected to PostgreSQL and `ALLOWED_ORIGINS=*`.
2. Deploy `frontend/` on Vercel with environment variable `VITE_API_BASE_URL=https://your-backend.onrender.com`.
