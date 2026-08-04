# SecureCode — Secure Technical Assessment & AI-Proctored Examination Platform

> **AI-Powered Candidate Assessment and Proctored Coding Examination Platform** by SecureCode.

---

## 🚀 Product Vision
SecureCode is an enterprise-grade SaaS platform that streamlines technical coding assessments. It consolidates the assessment power of HackerRank/Codility, secure compiler sandboxes, and dynamic AI-powered proctoring tools into a single unified ecosystem.

---

## 🏗️ System Architecture & Workflow

```mermaid
graph TD
    classDef client fill:#e0f2fe,stroke:#0369a1,stroke-width:2px;
    classDef server fill:#fef9c3,stroke:#a16207,stroke-width:2px;
    classDef db fill:#dcfce7,stroke:#15803d,stroke-width:2px;
    classDef sandbox fill:#f3e8ff,stroke:#6b21a8,stroke-width:2px;

    Candidate["Candidate / Student"]:::client
    Admin["Tenant / Super Admin"]:::client

    ViteApp["Vite Frontend (React, TanStack Query)"]:::client

    ExpressAPI["NodeJS Express REST API Gateway"]:::server
    ProctorService["Real-time AI Proctoring (Socket.IO, MediaPipe)"]:::server
    MySQL["MySQL Database (Multi-Tenant Schema)"]:::db
    Compiler["Compiler Sandbox (OneCompiler API / Local OS Executor)"]:::sandbox

    %% Interactions
    Candidate -->|Interacts with Test / IDE| ViteApp
    Admin -->|Manages Tests / Analytics| ViteApp

    ViteApp -->|REST Requests & JWT Auth| ExpressAPI
    ViteApp -->|Live Feed / Violation Signals| ProctorService

    ExpressAPI -->|Read/Write Operations| MySQL
    ExpressAPI -->|Sends Candidate Code to Evaluate| Compiler
    ProctorService -->|Saves Warning Violations| MySQL
    Compiler -->|Returns Output & Verdicts| ExpressAPI
```

---

## 👥 System Roles

The platform is designed with clear authorization boundaries separating administrative controls from candidate test environments:

### 1. Administrator
* **Scope**: Assessment curation and test session management.
* **Capabilities**:
  - Author MCQ, True/False, and coding questions.
  - Create and manage tests, assign candidates, and schedule test windows.
  - Review technical code submissions, test execution results, and detailed proctoring violation logs.

### 2. Candidate
* **Scope**: Secure candidate testing and assessments.
* **Capabilities**:
  - Solve assessments via an intuitive, multi-stage IDE (MCQs first, then Coding).
  - Write and execute code with real-time test case validation.
  - View individual results, scores, and detailed breakdowns post-submission.

---

## 🌟 Core Features

### 1. Secure Code Sandbox
* **Isolation**: Strict execution limits (256MB memory, 50% CPU, no network interfaces).
* **Language Support**: Java, Python, JavaScript, Go, Rust, C, C++, and SQL.
* **Fallback Executor**: Local runtime fallback handles execution if the execution daemon goes offline.

### 2. Real-Time AI Proctoring
* **Browser Proctoring**: Tracks page visibility blur, tab switches, and intercepts shortcuts (`F12`, `Ctrl+C/V`).
* **Media Proctoring**: Utilizes face detection, eye-tracking, and noise level thresholds to prevent cheating.
* **Live Feeds**: Pushes violation logs and suspicion scores instantly to administrators.

### 3. Contest Leaderboards
* **Scoring Engines**: Real-time standing tables calculated dynamically based on candidate test submissions.

---

## ⚙️ Quick Start (Development)

### Prerequisites
- Node.js 18+
- Java JDK 17+ (for Spring Boot compiler integration)
- MySQL 8.0+
- Redis (required for queues)
- Docker Desktop (optional, for code sandboxing)

### 1. Database Setup
```sql
CREATE DATABASE IF NOT EXISTS exposys_securecode;
USE exposys_securecode;
SOURCE database/schema.sql;
SOURCE database/enterprise_schema.sql;
```

Apply migrations to initialize multi-tenancy:
```bash
$env:PATH = "d:\EXPOSYS CODING\temp\node-bin;" + $env:PATH
node database/migrate_recruitment_multitenant.js
```

### 2. Start Backend & Frontend
Run the master PowerShell startup script:
```powershell
powershell -ExecutionPolicy Bypass -File .\start-dev.ps1
```

* **Frontend Web App**: `http://localhost:5173`
* **Backend REST API**: `http://localhost:5000`

---

## 🔑 Default Credentials

### Admin Portal
* **URL**: `http://localhost:5173/admin/login`
* **Email**: `admin@securecode.com`
* **Password**: `Admin@123`

### Candidate Account
* **URL**: `http://localhost:5173/login`
* **Email**: `test@example.com`
* **Password**: `password123`
