# SecureCode — Enterprise Placement & Talent Intelligence Platform

> **AI-Powered Campus Recruitment, Hiring, Assessment, and Interview Platform** by SecureCode.

---

## 🚀 Product Vision
SecureCode is an enterprise-grade multi-tenant SaaS platform that streamlines the campus placement and hiring lifecycle. It consolidates the assessment power of HackerRank/Codility, the pipeline management of Greenhouse/Lever, and the talent intelligence of modern AI tools into a single unified ecosystem.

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

The platform is built on a modular multi-tenant architecture, separating access and data access layers based on user personas:

### 1. Super Administrator
* **Scope**: Global platform control.
* **Capabilities**:
  - Provision and offboard College (academic) and Company (corporate) tenants.
  - Monitor global system health, API gateway throughput, and worker queue depths.
  - Audit global fraud reports and billing metrics.

### 2. College & Academy (Academic Tenant)
* **Scope**: Student lifecycle and placement preparation.
* **Capabilities**:
  - Onboard student profiles and manage academic batches.
  - Set placement eligibility criteria (CGPA boundaries, backlog constraints).
  - Author MCQ, SQL, and coding challenges for practice testing.
  - Access academic progress charts and monitor student performance analytics.

### 3. Company (Corporate Tenant)
* **Scope**: Applicant screening and hiring pipeline.
* **Capabilities**:
  - Create job postings and schedule campus hiring drives.
  - Track applicant stages via an interactive Kanban board (Applied, Screening, Test, Interview, Offered).
  - Use the AI Matchmaker to compute compatibility scores between CV uploads and Job Descriptions.
  - Review technical code evaluations and dynamic proctoring anomaly violation logs.

### 4. Candidate / Student
* **Scope**: Practice testing, assessments, and applications.
* **Capabilities**:
  - Setup resume profiles and extract skill metadata using the AI Parser.
  - Solve assessments via the Monaco Code Editor.
  - Track application statuses, calendar invites, and placement offers.
  - View real-time standings on global contest leaderboards.

---

## 🌟 Core Features

### 1. Secure Code Sandbox
* **Isolation**: Containers run with strict execution limits (256MB memory, 50% CPU, no network interfaces).
* **Language Support**: Java, Python, JavaScript, Go, Rust, C, C++, and SQL.
* **Fallback Executor**: Local runtime fallback handles execution if the Docker daemon goes offline.

### 2. AI Talent Intelligence
* **Resume Parser**: Fast extraction of contact info, education, and technical skills from PDFs.
* **Semantic Compatibility**: Computes keyword overlaps and semantic scores for applicant profiles.
* **AI Question Generation**: Generates custom coding questions and test cases based on selected tags.

### 3. Real-Time AI Proctoring
* **Browser Proctoring**: Tracks page visibility blur, tab switches, and intercepts shortcuts (`F12`, `Ctrl+C/V`).
* **Media Proctoring**: Utilizes MediaPipe for eye-tracking, face detection, and noise level thresholds.
* **Live Feeds**: Pushes alerts instantly to recruiters via Socket.IO connections.

### 4. Contest Leaderboards
* **Scoring Engines**: Real-time standing tables calculated using ICPC rules (penalty minutes) or Codeforces rules (declining points).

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
