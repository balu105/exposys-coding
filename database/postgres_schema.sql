-- ============================================================
-- SecureCode Platform — PostgreSQL Database Schema
-- ============================================================

-- Enable UUID extension for auto-generating unique identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
    created_at             TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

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
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_admin_role CHECK (role IN ('super_admin', 'admin', 'recruiter'))
);

CREATE INDEX IF NOT EXISTS idx_admins_email ON admins(email);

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
    id                  UUID          NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    title               VARCHAR(500)  NOT NULL,
    description         TEXT,
    duration_minutes    INTEGER       NOT NULL DEFAULT 60,
    allowed_languages   JSONB         DEFAULT '["python","javascript","java","cpp","c"]'::jsonb,
    start_time          TIMESTAMP,
    end_time            TIMESTAMP,
    proctoring_enabled  BOOLEAN       DEFAULT TRUE,
    is_published        BOOLEAN       DEFAULT FALSE,
    max_score           INTEGER       DEFAULT 100,
    pass_score          INTEGER       DEFAULT 40,
    instructions        TEXT,
    created_by          UUID          REFERENCES admins(id) ON DELETE SET NULL,
    created_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tests_start_time ON tests(start_time);
CREATE INDEX IF NOT EXISTS idx_tests_published  ON tests(is_published);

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
    status              VARCHAR(30) DEFAULT 'pending',
    started_at          TIMESTAMP,
    completed_at        TIMESTAMP,
    final_score         INTEGER,
    time_taken_minutes  INTEGER,
    assigned_at         TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    current_section     VARCHAR(30) DEFAULT 'mcq',
    section_started_at  TIMESTAMP,
    CONSTRAINT uq_test_user UNIQUE (test_id, user_id),
    CONSTRAINT chk_asgn_status CHECK (status IN ('pending','in_progress','completed','terminated','absent'))
);

CREATE INDEX IF NOT EXISTS idx_test_assignments_test   ON test_assignments(test_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_user   ON test_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_status ON test_assignments(status);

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
-- 16. TEST_MCQ_QUESTIONS (MCQ Layout & Choices mapping)
-- ============================================================
CREATE TABLE IF NOT EXISTS test_mcq_questions (
    id              UUID    NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    test_id         UUID    REFERENCES tests(id) ON DELETE CASCADE,
    mcq_question_id UUID    NOT NULL,
    question_text   TEXT    NOT NULL,
    option_a        TEXT    NOT NULL,
    option_b        TEXT    NOT NULL,
    option_c        TEXT,
    option_d        TEXT,
    correct_option  VARCHAR(2) NOT NULL,
    question_order  INTEGER DEFAULT 1,
    marks           INTEGER DEFAULT 5,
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
