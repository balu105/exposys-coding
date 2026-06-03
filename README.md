# Exposys SecureCode Platform

> **Enterprise AI-Proctored Coding Assessment Platform** by Exposys Data Labs

![Platform](https://img.shields.io/badge/Platform-Enterprise%20SaaS-blue)
![Stack](https://img.shields.io/badge/Stack-React%20%2B%20Node.js%20%2B%20MySQL-blueviolet)
![License](https://img.shields.io/badge/License-Proprietary-red)

---

## 🚀 Quick Start (Development)

### Prerequisites
- Node.js 18+
- MySQL 8+
- Docker + Docker Compose (optional, recommended for full-stack runtime)
- Optional Judge0 API Key for external compilation fallback

### 1. Clone & Setup

```bash
cd "d:\EXPOSYS CODING"
```

### 2. Database Setup

```sql
CREATE DATABASE IF NOT EXISTS exposys_securecode CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE exposys_securecode;
SOURCE database/schema.sql;
```

### 3. Backend Setup

```bash
cd server
copy .env.example .env
# Edit .env with your DB credentials, JWT secrets, email creds,
# and optional Judge0 API configuration if you want remote compile fallback.
npm install
npm run dev
```

> Backend API runs at **http://localhost:5000**

### 4. Frontend Setup

```bash
cd client
npm install
npm run dev
```

> Frontend UI runs at **http://localhost:5173**

---

## 🐳 Docker (Full Stack)

```bash
# Copy and fill in secrets
copy server\.env.example .env
# Edit values for email, secrets, and optional Gemini/Judge0 if needed

docker-compose up --build
```

> Full app is available at **http://localhost**
>
> The stack includes MySQL, Redis, Piston compiler service, Node API, React frontend, and Nginx.

---

## 🔑 Default Admin Credentials

| Email | Password |
|-------|----------|
| admin@exposysdatalabs.com | Admin@123 |

> ⚠️ **Change immediately after first login!**

Admin portal: **http://localhost:5173/admin/exposys-secure-panel**

---

## 📁 Project Structure

```
EXPOSYS CODING/
├── client/                  # React + Vite Frontend
│   ├── src/
│   │   ├── pages/          # landing, auth, candidate, test, admin
│   │   ├── components/     # reusable UI components
│   │   ├── redux/          # state management slices
│   │   ├── hooks/          # useProctor, useAutoSave, useTimer
│   │   ├── services/       # axios API layer
│   │   └── layouts/        # Public, Candidate, Admin, Test
│   └── Dockerfile
├── server/                  # Node.js + Express Backend
│   ├── controllers/        # auth, candidate, question, test, submission, proctor, analytics
│   ├── routes/             # REST API routes
│   ├── middlewares/        # auth, errorHandler, rateLimiter
│   ├── services/           # tokenService, emailService
│   ├── compiler/           # Judge0 integration
│   ├── socket/             # Socket.io real-time
│   ├── config/             # db.js
│   └── Dockerfile
├── database/
│   └── schema.sql          # Full MySQL schema (11 tables)
├── docker-compose.yml
└── README.md
```

---

## 🔐 Security Features

| Feature | Implementation |
|---------|---------------|
| JWT Auth | 15-min access + 7-day refresh tokens |
| Password Hashing | bcrypt 12 rounds |
| Rate Limiting | 200/15min general, 10/15min auth |
| CORS | Whitelist-only |
| Security Headers | Helmet.js |
| Cookie Security | httpOnly, SameSite=Strict |
| Input Validation | Joi schemas |
| SQL Injection | Parameterized queries |

---

## 🤖 AI Proctoring

- **Face Detection** — TensorFlow.js + MediaPipe
- **Multiple Person Detection** — Alert on 2+ faces
- **Tab Switch Detection** — Page Visibility API
- **Fullscreen Enforcement** — Fullscreen API
- **Audio Monitoring** — Web Audio API noise spikes
- **DevTools Blocking** — Keyboard shortcut interception
- **Copy/Paste Prevention** — Clipboard event blocking

---

## 🌐 API Endpoints

| Module | Base Path |
|--------|-----------|
| Auth | `POST /api/auth/register`, `/login`, `/admin/login` |
| Candidate | `GET /api/candidate/dashboard`, `/tests`, `/results` |
| Questions | `GET/POST/PUT/DELETE /api/questions` |
| Tests | `GET/POST/PUT/DELETE /api/tests` |
| Submissions | `POST /api/submissions/run`, `/submit` |
| Proctoring | `POST /api/proctor/log`, `GET /api/proctor/activities` |
| Analytics | `GET /api/analytics/dashboard`, `/export/:testId` |

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS v3, Framer Motion |
| State | Redux Toolkit, React Query |
| IDE | Monaco Editor |
| Backend | Node.js, Express.js |
| Database | MySQL 8+ |
| Auth | JWT, bcrypt, httpOnly cookies |
| Compiler | Judge0 API |
| Real-time | Socket.io |
| Charts | Recharts |
| AI Proctor | TensorFlow.js, MediaPipe |
| Deployment | Docker, Nginx |

---

*© 2026 Exposys Data Labs. All rights reserved.*
