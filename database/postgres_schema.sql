-- ============================================================
-- SecureCode Platform — PostgreSQL Database Schema
-- ============================================================

-- Enable UUID extension for auto-generating unique identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 0. TENANTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tenants (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    name       VARCHAR(150)  NOT NULL,
    type       VARCHAR(50)   NOT NULL CHECK (type IN ('college', 'company')),
    status     VARCHAR(50)   DEFAULT 'trial' CHECK (status IN ('active', 'suspended', 'trial')),
    settings   JSONB         DEFAULT NULL,
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

-- Seed Default Campus Tenant
INSERT INTO tenants (id, name, type, status)
VALUES ('00000000-0000-0000-0000-000000000000', 'Exposys Default College', 'college', 'active')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 1. USERS (Candidates)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id                     UUID          NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    full_name              VARCHAR(255)  NOT NULL,
    email                  VARCHAR(255)  UNIQUE NOT NULL,
    phone                  VARCHAR(20),
    password_hash          VARCHAR(255)  NOT NULL,
    college_name           VARCHAR(255),
    resume_url             VARCHAR(500),
    is_verified            BOOLEAN       DEFAULT FALSE,
    verification_token     VARCHAR(255),
    reset_password_token   VARCHAR(255),
    reset_password_expires TIMESTAMP,
    refresh_token          TEXT,
    avatar_url             VARCHAR(500),
    tenant_id              UUID          REFERENCES tenants(id) ON DELETE SET NULL,
    role                   VARCHAR(50)   DEFAULT 'student',
    created_at             TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Idempotency check: add columns in case the table existed before
ALTER TABLE users ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'student';
UPDATE users SET tenant_id = '00000000-0000-0000-0000-000000000000' WHERE tenant_id IS NULL;

-- ============================================================
-- 2. ADMINS
-- ============================================================
CREATE TABLE IF NOT EXISTS admins (
    id            UUID          NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    full_name     VARCHAR(255)  NOT NULL,
    email         VARCHAR(255)  UNIQUE NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    role          VARCHAR(50)   DEFAULT 'admin',
    refresh_token TEXT,
    last_login    TIMESTAMP,
    tenant_id     UUID          REFERENCES tenants(id) ON DELETE SET NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_admin_role CHECK (role IN ('super_admin', 'admin', 'recruiter'))
);

CREATE INDEX IF NOT EXISTS idx_admins_email ON admins(email);

-- Idempotency check: add columns in case the table existed before
ALTER TABLE admins ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL;
UPDATE admins SET tenant_id = '00000000-0000-0000-0000-000000000000' WHERE tenant_id IS NULL;

-- ============================================================
-- 3. QUESTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS questions (
    id                UUID          NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    title             VARCHAR(500)  NOT NULL,
    slug              VARCHAR(500)  UNIQUE NOT NULL,
    description       TEXT          NOT NULL,
    constraints       TEXT,
    input_format      TEXT,
    output_format     TEXT,
    sample_input      TEXT,
    sample_output     TEXT,
    explanation       TEXT,
    hidden_test_cases JSONB         DEFAULT '[]'::jsonb,
    difficulty        VARCHAR(20)   DEFAULT 'medium',
    tags              JSONB         DEFAULT '[]'::jsonb,
    time_limit_ms     INTEGER       DEFAULT 2000,
    memory_limit_mb   INTEGER       DEFAULT 256,
    starter_code      JSONB         DEFAULT '{}'::jsonb,
    is_active         BOOLEAN       DEFAULT TRUE,
    created_by        UUID          REFERENCES admins(id) ON DELETE SET NULL,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_question_diff CHECK (difficulty IN ('easy', 'medium', 'hard'))
);

CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_search ON questions USING GIN(to_tsvector('english', title || ' ' || description));

-- ============================================================
-- 4. TESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tests (
    id                      UUID          NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    title                   VARCHAR(500)  NOT NULL,
    description             TEXT,
    duration_minutes        INTEGER       NOT NULL DEFAULT 60,
    allowed_languages       JSONB         DEFAULT '["python","javascript","java","cpp","c"]'::jsonb,
    start_time              TIMESTAMP,
    end_time                TIMESTAMP,
    proctoring_enabled      BOOLEAN       DEFAULT TRUE,
    is_published            BOOLEAN       DEFAULT FALSE,
    max_score               INTEGER       DEFAULT 100,
    pass_score              INTEGER       DEFAULT 40,
    instructions            TEXT,
    mcq_duration_minutes    INTEGER       DEFAULT 0,
    coding_duration_minutes INTEGER       DEFAULT 0,
    created_by              UUID          REFERENCES admins(id) ON DELETE SET NULL,
    created_at              TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tests_start_time ON tests(start_time);
CREATE INDEX IF NOT EXISTS idx_tests_published  ON tests(is_published);

-- Idempotency check: add columns in case the table existed before
ALTER TABLE tests ADD COLUMN IF NOT EXISTS mcq_duration_minutes INTEGER DEFAULT 0;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS coding_duration_minutes INTEGER DEFAULT 0;

-- ============================================================
-- 5. TEST_QUESTIONS (Many-to-Many)
-- ============================================================
CREATE TABLE IF NOT EXISTS test_questions (
    id             UUID    NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id        UUID    REFERENCES tests(id) ON DELETE CASCADE,
    question_id    UUID    REFERENCES questions(id) ON DELETE CASCADE,
    question_order INTEGER DEFAULT 1,
    marks          INTEGER DEFAULT 10,
    CONSTRAINT uq_test_question UNIQUE (test_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_test_questions_test ON test_questions(test_id);

-- ============================================================
-- 6. TEST_ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS test_assignments (
    id                  UUID        NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id             UUID        REFERENCES tests(id) ON DELETE CASCADE,
    user_id             UUID        REFERENCES users(id) ON DELETE CASCADE,
    status              VARCHAR(50) DEFAULT 'pending',
    started_at          TIMESTAMP,
    completed_at        TIMESTAMP,
    final_score         INTEGER,
    time_taken_minutes  INTEGER,
    assigned_at         TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    current_section     VARCHAR(30) DEFAULT 'mcq',
    section_started_at  TIMESTAMP,
    mcq_order           JSONB,
    coding_order        JSONB,
    CONSTRAINT uq_test_user UNIQUE (test_id, user_id),
    CONSTRAINT chk_asgn_status CHECK (status IN ('assigned','pending','in_progress','completed','terminated','absent'))
);

CREATE INDEX IF NOT EXISTS idx_test_assignments_test   ON test_assignments(test_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_user   ON test_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_status ON test_assignments(status);

-- Idempotency check: add columns and adjust check constraints for existing tables
ALTER TABLE test_assignments ADD COLUMN IF NOT EXISTS mcq_order JSONB;
ALTER TABLE test_assignments ADD COLUMN IF NOT EXISTS coding_order JSONB;
ALTER TABLE test_assignments DROP CONSTRAINT IF EXISTS chk_asgn_status;
ALTER TABLE test_assignments ADD CONSTRAINT chk_asgn_status CHECK (status IN ('assigned','pending','in_progress','completed','terminated','absent'));

-- ============================================================
-- 7. SUBMISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS submissions (
    id                 UUID        NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id            UUID        REFERENCES tests(id) ON DELETE CASCADE,
    user_id            UUID        REFERENCES users(id) ON DELETE CASCADE,
    question_id        UUID        REFERENCES questions(id) ON DELETE CASCADE,
    code               TEXT        NOT NULL,
    language           VARCHAR(50) NOT NULL,
    status             VARCHAR(30) DEFAULT 'pending',
    score              INTEGER     DEFAULT 0,
    test_cases_passed  INTEGER     DEFAULT 0,
    total_test_cases   INTEGER     DEFAULT 0,
    execution_time_ms  INTEGER,
    memory_used_mb     INTEGER,
    is_final           BOOLEAN     DEFAULT FALSE,
    submitted_at       TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_sub_status CHECK (status IN ('pending','running','accepted','wrong_answer','time_limit','memory_limit','runtime_error','compile_error'))
);

CREATE INDEX IF NOT EXISTS idx_submissions_test_user   ON submissions(test_id, user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status      ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_submitted   ON submissions(submitted_at DESC);

-- ============================================================
-- 8. EXECUTION_RESULTS
-- ============================================================
CREATE TABLE IF NOT EXISTS execution_results (
    id               UUID    NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    submission_id    UUID    REFERENCES submissions(id) ON DELETE CASCADE,
    test_case_index  INTEGER NOT NULL,
    expected_output  TEXT,
    actual_output    TEXT,
    passed           BOOLEAN DEFAULT FALSE,
    time_ms          INTEGER,
    memory_kb        INTEGER,
    error_message    TEXT,
    is_hidden        BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_execution_results_submission ON execution_results(submission_id);

-- ============================================================
-- 9. PROCTOR_LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS proctor_logs (
    id             UUID        NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id        UUID        REFERENCES users(id) ON DELETE CASCADE,
    test_id        UUID        REFERENCES tests(id) ON DELETE CASCADE,
    event_type     VARCHAR(50) NOT NULL,
    severity       VARCHAR(20) DEFAULT 'medium',
    details        JSONB       DEFAULT '{}'::jsonb,
    screenshot_url VARCHAR(500),
    timestamp      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_proctor_event CHECK (event_type IN ('tab_switch','fullscreen_exit','copy_attempt','paste_attempt','right_click','devtools_open','face_missing','multiple_faces','phone_detected','noise_spike','test_start','test_submit','test_terminate','keyboard_shortcut_blocked','idle_detected')),
    CONSTRAINT chk_proctor_severity CHECK (severity IN ('low','medium','high','critical'))
);

CREATE INDEX IF NOT EXISTS idx_proctor_logs_user_test  ON proctor_logs(user_id, test_id);
CREATE INDEX IF NOT EXISTS idx_proctor_logs_event_type ON proctor_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_proctor_logs_timestamp  ON proctor_logs(timestamp);

-- ============================================================
-- 10. SUSPICIOUS_ACTIVITIES
-- ============================================================
CREATE TABLE IF NOT EXISTS suspicious_activities (
    id                    UUID        NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id               UUID        REFERENCES users(id) ON DELETE CASCADE,
    test_id               UUID        REFERENCES tests(id) ON DELETE CASCADE,
    suspicion_score       INTEGER     DEFAULT 0,
    tab_switches          INTEGER     DEFAULT 0,
    fullscreen_exits      INTEGER     DEFAULT 0,
    copy_attempts         INTEGER     DEFAULT 0,
    face_missing_events   INTEGER     DEFAULT 0,
    multiple_face_events  INTEGER     DEFAULT 0,
    noise_spike_events    INTEGER     DEFAULT 0,
    devtools_opens        INTEGER     DEFAULT 0,
    phone_detected_events INTEGER     DEFAULT 0,
    risk_level            VARCHAR(20) DEFAULT 'low',
    flagged_for_review    BOOLEAN     DEFAULT FALSE,
    updated_at            TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_suspicious_user_test UNIQUE (user_id, test_id),
    CONSTRAINT chk_suspicious_risk CHECK (risk_level IN ('low','medium','high','critical'))
);

CREATE INDEX IF NOT EXISTS idx_suspicious_activities_test    ON suspicious_activities(test_id);
CREATE INDEX IF NOT EXISTS idx_suspicious_activities_score   ON suspicious_activities(suspicion_score);
CREATE INDEX IF NOT EXISTS idx_suspicious_activities_flagged ON suspicious_activities(flagged_for_review);

-- ============================================================
-- 11. NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id         UUID        NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id    UUID        REFERENCES users(id) ON DELETE CASCADE,
    type       VARCHAR(50) NOT NULL,
    title      VARCHAR(255) NOT NULL,
    message    TEXT        NOT NULL,
    is_read    BOOLEAN     DEFAULT FALSE,
    action_url VARCHAR(500),
    created_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_notification_type CHECK (type IN ('test_assigned','test_reminder','result_ready','warning','system'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- ============================================================
-- 12. PROBLEM_TEST_CASES
-- ============================================================
CREATE TABLE IF NOT EXISTS problem_test_cases (
    id              UUID    NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    question_id     UUID    NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    input           TEXT    NOT NULL,
    expected_output TEXT    NOT NULL,
    is_hidden       BOOLEAN DEFAULT FALSE,
    case_order      INTEGER DEFAULT 1,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_problem_test_cases_question ON problem_test_cases(question_id);
CREATE INDEX IF NOT EXISTS idx_problem_test_cases_hidden   ON problem_test_cases(is_hidden);

-- ============================================================
-- 13. CODE_DRAFTS
-- ============================================================
CREATE TABLE IF NOT EXISTS code_drafts (
    id           UUID        NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id  UUID        REFERENCES questions(id) ON DELETE SET NULL,
    test_id      UUID        REFERENCES tests(id) ON DELETE SET NULL,
    language     VARCHAR(50) NOT NULL,
    code         TEXT        NOT NULL,
    created_at   TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP   DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_code_drafts_user ON code_drafts(user_id);

-- ============================================================
-- 14. LEADERBOARD
-- ============================================================
CREATE TABLE IF NOT EXISTS leaderboard (
    id              UUID      NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id         UUID      REFERENCES tests(id) ON DELETE CASCADE,
    contest_id      UUID,
    user_id         UUID      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score           INTEGER   DEFAULT 0,
    rank            INTEGER,
    ranking         INTEGER,
    penalty_minutes INTEGER   DEFAULT 0,
    problems_solved INTEGER   DEFAULT 0,
    last_submission TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_leaderboard_test_user UNIQUE (test_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_test ON leaderboard(test_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard(score DESC);

-- ============================================================
-- 15. SESSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
    id            UUID         NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id       UUID         REFERENCES users(id) ON DELETE CASCADE,
    admin_id      UUID         REFERENCES admins(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address    VARCHAR(45),
    user_agent    TEXT,
    is_active     BOOLEAN      DEFAULT TRUE,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    expires_at    TIMESTAMP    NOT NULL,
    CONSTRAINT chk_session_owner CHECK (user_id IS NOT NULL OR admin_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_sessions_user  ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_admin ON sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(session_token);

-- ============================================================
-- 15b. MCQ_QUESTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS mcq_questions (
    id             UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    title          VARCHAR(255)  NOT NULL,
    slug           VARCHAR(255)  UNIQUE NOT NULL,
    description    TEXT,
    options        JSONB         NOT NULL,
    correct_answer VARCHAR(50)   NOT NULL,
    difficulty     VARCHAR(20)   DEFAULT 'medium',
    tags           JSONB,
    is_active      BOOLEAN       DEFAULT TRUE,
    created_by     UUID          REFERENCES admins(id) ON DELETE SET NULL,
    created_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 16. TEST_MCQ_QUESTIONS (MCQ Layout & Choices mapping)
-- ============================================================
DROP TABLE IF EXISTS test_mcq_questions CASCADE;
CREATE TABLE IF NOT EXISTS test_mcq_questions (
    id              UUID    NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id         UUID    REFERENCES tests(id) ON DELETE CASCADE,
    mcq_question_id UUID    NOT NULL REFERENCES mcq_questions(id) ON DELETE CASCADE,
    question_order  INTEGER DEFAULT 1,
    marks           INTEGER DEFAULT 10,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_test_mcq_test ON test_mcq_questions(test_id);

-- ============================================================
-- 17. MCQ_SUBMISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS mcq_submissions (
    id              UUID    NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id         UUID    REFERENCES tests(id) ON DELETE CASCADE,
    user_id         UUID    REFERENCES users(id) ON DELETE CASCADE,
    question_id     UUID    NOT NULL,
    selected_option VARCHAR(2) NOT NULL,
    is_correct      BOOLEAN DEFAULT FALSE,
    submitted_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_mcq_sub UNIQUE (test_id, user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_mcq_sub_test_user ON mcq_submissions(test_id, user_id);

-- ============================================================
-- SEED DEFAULT ADMIN USER (admin@securecode.com / Admin@123)
-- ============================================================
INSERT INTO admins (id, full_name, email, password_hash, role)
VALUES (
    'd84fde90-50d4-42f0-9a2c-d9c9b4e1837f',
    'Admin Console',
    'admin@securecode.com',
    '$2b$12$nd1Jm3hTMv9gv./46atOmuDRdO1zjVcIExCBeveSp4IkGlV1d1.de',
    'super_admin'
) ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- 18. ENTERPRISE REDESIGN BOUNDED CONTEXT TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS academic_years (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id  UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    year_name  VARCHAR(100)  NOT NULL,
    status     VARCHAR(50)   DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS departments (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id  UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name       VARCHAR(255)  NOT NULL,
    code       VARCHAR(50),
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS faculty (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id     UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    department_id UUID          NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    full_name     VARCHAR(255)  NOT NULL,
    email         VARCHAR(255)  UNIQUE NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    is_active     BOOLEAN       DEFAULT TRUE,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS batches (
    id               UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id        UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id UUID          NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    name             VARCHAR(150)  NOT NULL,
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS semesters (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    batch_id        UUID          NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    semester_number INTEGER       NOT NULL,
    name            VARCHAR(100),
    created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS placement_drives (
    id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id   UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title       VARCHAR(255)  NOT NULL,
    description TEXT,
    start_date  DATE,
    end_date    DATE,
    status      VARCHAR(50)   DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
    created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS eligibility_rules (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id            UUID          NOT NULL REFERENCES placement_drives(id) ON DELETE CASCADE,
    min_cgpa            DECIMAL(3,2),
    max_backlogs        INTEGER       DEFAULT 0,
    allowed_departments JSONB         DEFAULT NULL,
    created_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS companies (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id  UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name       VARCHAR(255)  NOT NULL,
    industry   VARCHAR(150),
    website    VARCHAR(255),
    logo_url   VARCHAR(500),
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS recruiters (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id    UUID          NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    full_name     VARCHAR(255)  NOT NULL,
    email         VARCHAR(255)  UNIQUE NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hiring_managers (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id    UUID          NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    full_name     VARCHAR(255)  NOT NULL,
    email         VARCHAR(255)  UNIQUE NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS interviewers (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id    UUID          NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    full_name     VARCHAR(255)  NOT NULL,
    email         VARCHAR(255)  UNIQUE NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS job_postings (
    id             UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id     UUID          NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title          VARCHAR(255)  NOT NULL,
    description    TEXT          NOT NULL,
    requirements   TEXT,
    skills_required JSONB         DEFAULT NULL,
    location       VARCHAR(150),
    salary_package VARCHAR(100),
    status         VARCHAR(50)   DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
    created_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS candidate_pipeline (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id     UUID          NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    student_id UUID          NOT NULL,
    stage      VARCHAR(50)   DEFAULT 'applied' CHECK (stage IN ('applied', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected')),
    ai_score   INTEGER       DEFAULT NULL,
    feedback   TEXT,
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS offers (
    id             UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id         UUID          NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    student_id     UUID          NOT NULL,
    salary_offered VARCHAR(100),
    joining_date   DATE,
    status         VARCHAR(50)   DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    created_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS students (
    id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID          UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    college_id  UUID,
    batch_id    UUID,
    semester_id UUID,
    cgpa        DECIMAL(3,2),
    backlogs    INTEGER       DEFAULT 0,
    created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_profiles (
    id           UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id   UUID          UNIQUE NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    headline     VARCHAR(255),
    bio          TEXT,
    resume_url   VARCHAR(500),
    github_url   VARCHAR(255),
    linkedin_url VARCHAR(255),
    created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_skills (
    id           UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id   UUID          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    skill_name   VARCHAR(100)  NOT NULL,
    proficiency  VARCHAR(50)   DEFAULT 'beginner' CHECK (proficiency IN ('beginner', 'intermediate', 'expert')),
    created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jobs (
    id                   UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id            UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title                VARCHAR(255)  NOT NULL,
    description          TEXT          NOT NULL,
    requirements         TEXT,
    skills_required      JSONB         DEFAULT NULL,
    eligibility_criteria JSONB         DEFAULT NULL,
    location             VARCHAR(150),
    salary_package       VARCHAR(100),
    status               VARCHAR(50)   DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
    created_at           TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS job_applications (
    id                 UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id             UUID          NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    student_id         UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status             VARCHAR(50)   DEFAULT 'applied' CHECK (status IN ('applied', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected')),
    ai_screening_score INTEGER       DEFAULT NULL,
    ats_metrics        JSONB         DEFAULT NULL,
    applied_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_job_student UNIQUE (job_id, student_id)
);

CREATE TABLE IF NOT EXISTS campus_drives (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id          UUID          NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name                VARCHAR(255)  NOT NULL,
    hiring_type         VARCHAR(50)   DEFAULT 'on_campus' CHECK (hiring_type IN ('on_campus', 'pool_campus', 'off_campus')),
    internship_fulltime VARCHAR(50)   DEFAULT 'full_time' CHECK (internship_fulltime IN ('internship', 'full_time', 'intern_to_fte')),
    passing_year        INTEGER       NOT NULL,
    min_cgpa            DECIMAL(3,2)  NOT NULL,
    allowed_backlogs    INTEGER       DEFAULT 0,
    salary_package      VARCHAR(100)  NOT NULL,
    registration_start  TIMESTAMP     NOT NULL,
    registration_end    TIMESTAMP     NOT NULL,
    assessment_schedule TIMESTAMP,
    interview_schedule  TIMESTAMP,
    offer_release_date  TIMESTAMP,
    status              VARCHAR(50)   DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'closed', 'archived')),
    archived            BOOLEAN       DEFAULT FALSE,
    created_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drive_colleges (
    id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id          UUID          NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    college_tenant_id UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_drive_college UNIQUE (drive_id, college_tenant_id)
);

CREATE TABLE IF NOT EXISTS drive_workflows (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id   UUID          UNIQUE NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drive_workflow_rounds (
    id             UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id    UUID          NOT NULL REFERENCES drive_workflows(id) ON DELETE CASCADE,
    round_type     VARCHAR(100)  NOT NULL,
    sequence_order INTEGER       NOT NULL,
    is_enabled     BOOLEAN       DEFAULT TRUE,
    config         JSONB         DEFAULT NULL,
    created_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drive_resume_rules (
    id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id          UUID          UNIQUE NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    screening_mode    VARCHAR(50)   DEFAULT 'manual' CHECK (screening_mode IN ('ai', 'manual', 'hybrid')),
    min_cgpa          DECIMAL(3,2),
    skills            JSONB         DEFAULT NULL,
    projects_count    INTEGER       DEFAULT 0,
    experience_months INTEGER       DEFAULT 0,
    keywords          JSONB         DEFAULT NULL,
    min_ats_score     INTEGER       DEFAULT 0,
    min_ai_score      INTEGER       DEFAULT 0,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drive_assessment_templates (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id   UUID          NOT NULL REFERENCES drive_workflow_rounds(id) ON DELETE CASCADE,
    test_id    UUID          NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drive_interview_configurations (
    id               UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id         UUID          NOT NULL REFERENCES drive_workflow_rounds(id) ON DELETE CASCADE,
    interview_type   VARCHAR(50)   DEFAULT 'mixed',
    question_count   INTEGER       DEFAULT 5,
    duration_minutes INTEGER       DEFAULT 15,
    difficulty       VARCHAR(50)   DEFAULT 'medium',
    language         VARCHAR(50)   DEFAULT 'english',
    eval_parameters  JSONB         DEFAULT NULL,
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drive_candidate_pipeline (
    id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id          UUID          NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    student_id        UUID          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    current_round_index INTEGER     DEFAULT 0,
    status            VARCHAR(50)   DEFAULT 'registered' CHECK (status IN ('registered', 'in_progress', 'promoted', 'rejected', 'hold', 'offered', 'joined')),
    remarks           TEXT,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_drive_student UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS drive_round_results (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    pipeline_id     UUID          NOT NULL REFERENCES drive_candidate_pipeline(id) ON DELETE CASCADE,
    round_id        UUID          NOT NULL REFERENCES drive_workflow_rounds(id) ON DELETE CASCADE,
    score           DECIMAL(5,2)  DEFAULT NULL,
    status          VARCHAR(50)   DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'passed', 'failed', 'hold', 'cheating_flagged')),
    remarks         TEXT,
    recruiter_notes TEXT,
    cheating_alerts JSONB         DEFAULT NULL,
    created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pipeline_round UNIQUE (pipeline_id, round_id)
);

CREATE TABLE IF NOT EXISTS drive_offers (
    id           UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id     UUID          NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    student_id   UUID          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    ctc          VARCHAR(100)  NOT NULL,
    location     VARCHAR(150),
    joining_date DATE,
    status       VARCHAR(50)   DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    document_url VARCHAR(500),
    created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_drive_offer_student UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS college_drive_invitations (
    id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id          UUID          NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    college_tenant_id UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    status            VARCHAR(50)   DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
    remarks           TEXT,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_drive_invitation UNIQUE (drive_id, college_tenant_id)
);

CREATE TABLE IF NOT EXISTS student_drive_approvals (
    id                 UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id           UUID          NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    student_id         UUID          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    eligibility_status VARCHAR(50)   DEFAULT 'eligible' CHECK (eligibility_status IN ('eligible', 'manual_approved', 'disqualified')),
    remarks            TEXT,
    created_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_drive_approval UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS student_nominations (
    id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    drive_id          UUID          NOT NULL REFERENCES campus_drives(id) ON DELETE CASCADE,
    student_id        UUID          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    nomination_status VARCHAR(50)   DEFAULT 'pending' CHECK (nomination_status IN ('pending', 'approved', 'withdrawn')),
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_nomination UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS practice_assessments (
    id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_tenant_id UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    test_id           UUID          NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    title             VARCHAR(255)  NOT NULL,
    type              VARCHAR(50)   DEFAULT 'coding' CHECK (type IN ('mcq', 'coding', 'sql', 'aptitude', 'english', 'mock_ai')),
    is_mandatory      BOOLEAN       DEFAULT FALSE,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS practice_results (
    id           UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    practice_id  UUID          NOT NULL REFERENCES practice_assessments(id) ON DELETE CASCADE,
    student_id   UUID          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    score        DECIMAL(5,2)  DEFAULT NULL,
    status       VARCHAR(50)   DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'passed', 'failed')),
    completed_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_practice UNIQUE (practice_id, student_id)
);

CREATE TABLE IF NOT EXISTS college_settings (
    id                       UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_tenant_id        UUID          UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    default_min_cgpa         DECIMAL(3,2)  DEFAULT 6.0,
    default_max_backlogs     INTEGER       DEFAULT 0,
    allowed_email_domains    JSONB         DEFAULT NULL,
    notification_preferences JSONB         DEFAULT NULL,
    created_at               TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);
