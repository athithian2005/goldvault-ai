# Gold Loan AI System

Gold Loan AI System is a full-stack application for gold-loan operations.

- Backend: Django + Django REST Framework
- Frontend: React + Vite
- Database: SQLite (default)

## Prerequisites
- Python 3.9+
- Node.js 18+
- npm

## Project Paths
- Backend root: `e:\gold\gold_loan_ai_system`
- Frontend: `e:\gold\gold_loan_ai_system\frontend`

## 1) Backend Setup
```bash
cd e:\gold\gold_loan_ai_system
python -m venv venv
```

Activate venv:
- PowerShell:
```powershell
.\venv\Scripts\Activate.ps1
```
- CMD:
```cmd
venv\Scripts\activate.bat
```

Install dependencies:
```bash
pip install django djangorestframework django-cors-headers pillow python-dateutil djangorestframework-simplejwt
```

Run migrations:
```bash
python manage.py migrate
```

Start backend:
```bash
python manage.py runserver
```

Backend URL: `http://127.0.0.1:8000`

## 2) Frontend Setup
```bash
cd e:\gold\gold_loan_ai_system\frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## 3) Login

### Admin Login
Open:
- `http://localhost:5173/admin/login`

Use Django user credentials.

If you do not have an admin user:
```bash
cd e:\gold\gold_loan_ai_system
venv\Scripts\python.exe manage.py createsuperuser
```

### Customer Login
Open customer portal from UI or directly:
- `http://localhost:5173/customer/login`

Customer authentication requires:
- `ticket_number` (loan ID)
- `mobile` (customer phone)

One customer can have multiple loan IDs.

## 4) Roles and Access
- `ADMIN`: full access (AI, vault release, dashboards, audit logs, account management)
- `STAFF`: daily operations (create loans, payments, cash drawer, new entries)
- `AUDITOR`: read-only access to records/reports/audit views

## 5) API Notes
- Frontend uses relative API routes (`/api/...`).
- Vite dev proxy forwards `/api` to `http://127.0.0.1:8000`.
- Admin/financial APIs are protected (JWT required).

## 6) Database
- Default DB file: `db.sqlite3`
- Rebuild schema:
```bash
python manage.py makemigrations
python manage.py migrate
```

## 7) Common Issues

### `Set-ExecutionPolicy` not recognized
You are in CMD, not PowerShell. Use PowerShell for:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### Backend not reachable
- Ensure backend terminal is running `python manage.py runserver`.

### Frontend build/dev issues
- Run `npm install` inside `frontend`.

### 401 Unauthorized on admin buttons
- Login at `/admin/login` first.
- If session expired, logout/login again.

### Port already in use
Run on another port:
```bash
python manage.py runserver 8080
```
Then update Vite proxy target if needed.
