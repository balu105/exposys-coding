-- ============================================================
-- Exposys SecureCode Platform — MySQL Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS exposys_securecode CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE exposys_securecode;

-- ============================================================
-- 1. USERS (Candidates)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id                    CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    full_name             VARCHAR(255) NOT NULL,
    email                 VARCHAR(255) UNIQUE NOT NULL,
    phone                 VARCHAR(20),
    password_hash         VARCHAR(255) NOT NULL,
    college_name          VARCHAR(255),
    resume_url            VARCHAR(500),
    is_verified           TINYINT(1)   DEFAULT 0,
    verification_token    VARCHAR(255),
    reset_password_token  VARCHAR(255),
    reset_password_expires DATETIME,
    refresh_token         TEXT,
    avatar_url            VARCHAR(500),
    created_at            DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- 2. ADMINS
-- ============================================================
CREATE TABLE IF NOT EXISTS admins (
    id            CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    full_name     VARCHAR(255) NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(50)  DEFAULT 'admin',
    refresh_token TEXT,
    last_login    DATETIME,
    created_at    DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CHECK (role IN ('super_admin', 'admin', 'recruiter'))
);

CREATE INDEX idx_admins_email ON admins(email);

-- ============================================================
-- 3. QUESTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS questions (
    id               CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    title            VARCHAR(500) NOT NULL,
    slug             VARCHAR(500) UNIQUE NOT NULL,
    description      TEXT         NOT NULL,
    constraints      TEXT,
    input_format     TEXT,
    output_format    TEXT,
    sample_input     TEXT,
    sample_output    TEXT,
    explanation      TEXT,
    hidden_test_cases JSON        DEFAULT (JSON_ARRAY()),
    difficulty       VARCHAR(20)  DEFAULT 'medium',
    tags             JSON         DEFAULT (JSON_ARRAY()),
    time_limit_ms    INT          DEFAULT 2000,
    memory_limit_mb  INT          DEFAULT 256,
    starter_code     JSON         DEFAULT (JSON_OBJECT()),
    is_active        TINYINT(1)   DEFAULT 1,
    created_by       CHAR(36),
    created_at       DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE INDEX idx_questions_difficulty ON questions(difficulty);
CREATE FULLTEXT INDEX idx_questions_title_ft ON questions(title, description);

-- ============================================================
-- 4. TESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tests (
    id                  CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    title               VARCHAR(500) NOT NULL,
    description         TEXT,
    duration_minutes    INT          NOT NULL DEFAULT 60,
    allowed_languages   JSON         DEFAULT (JSON_ARRAY('python','javascript','java','cpp','c')),
    start_time          DATETIME,
    end_time            DATETIME,
    proctoring_enabled  TINYINT(1)   DEFAULT 1,
    is_published        TINYINT(1)   DEFAULT 0,
    max_score           INT          DEFAULT 100,
    pass_score          INT          DEFAULT 40,
    instructions        TEXT,
    created_by          CHAR(36),
    created_at          DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE INDEX idx_tests_start_time ON tests(start_time);
CREATE INDEX idx_tests_published  ON tests(is_published);

-- ============================================================
-- 5. TEST_QUESTIONS (Many-to-Many)
-- ============================================================
CREATE TABLE IF NOT EXISTS test_questions (
    id             CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    test_id        CHAR(36),
    question_id    CHAR(36),
    question_order INT      DEFAULT 1,
    marks          INT      DEFAULT 10,
    UNIQUE KEY uq_test_question (test_id, question_id),
    FOREIGN KEY (test_id)     REFERENCES tests(id)     ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id)  ON DELETE CASCADE
);

CREATE INDEX idx_test_questions_test ON test_questions(test_id);

-- ============================================================
-- 6. TEST_ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS test_assignments (
    id                  CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    test_id             CHAR(36),
    user_id             CHAR(36),
    status              VARCHAR(30) DEFAULT 'pending',
    started_at          DATETIME,
    completed_at        DATETIME,
    final_score         INT,
    time_taken_minutes  INT,
    assigned_at         DATETIME    DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_test_user (test_id, user_id),
    CHECK (status IN ('pending','in_progress','completed','terminated','absent')),
    FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_test_assignments_test   ON test_assignments(test_id);
CREATE INDEX idx_test_assignments_user   ON test_assignments(user_id);
CREATE INDEX idx_test_assignments_status ON test_assignments(status);

-- ============================================================
-- 7. SUBMISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS submissions (
    id                 CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    test_id            CHAR(36),
    user_id            CHAR(36),
    question_id        CHAR(36),
    code               LONGTEXT    NOT NULL,
    language           VARCHAR(50) NOT NULL,
    status             VARCHAR(30) DEFAULT 'pending',
    score              INT         DEFAULT 0,
    test_cases_passed  INT         DEFAULT 0,
    total_test_cases   INT         DEFAULT 0,
    execution_time_ms  INT,
    memory_used_mb     INT,
    is_final           TINYINT(1)  DEFAULT 0,
    submitted_at       DATETIME    DEFAULT CURRENT_TIMESTAMP,
    CHECK (status IN ('pending','running','accepted','wrong_answer','time_limit','memory_limit','runtime_error','compile_error')),
    FOREIGN KEY (test_id)     REFERENCES tests(id)     ON DELETE CASCADE,
    FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE INDEX idx_submissions_test_user   ON submissions(test_id, user_id);
CREATE INDEX idx_submissions_status      ON submissions(status);
CREATE INDEX idx_submissions_submitted   ON submissions(submitted_at);

-- ============================================================
-- 8. EXECUTION_RESULTS
-- ============================================================
CREATE TABLE IF NOT EXISTS execution_results (
    id               CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    submission_id    CHAR(36),
    test_case_index  INT        NOT NULL,
    expected_output  TEXT,
    actual_output    TEXT,
    passed           TINYINT(1) DEFAULT 0,
    time_ms          INT,
    memory_kb        INT,
    error_message    TEXT,
    is_hidden        TINYINT(1) DEFAULT 0,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
);

CREATE INDEX idx_execution_results_submission ON execution_results(submission_id);

-- ============================================================
-- 9. PROCTOR_LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS proctor_logs (
    id             CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id        CHAR(36),
    test_id        CHAR(36),
    event_type     VARCHAR(50) NOT NULL,
    severity       VARCHAR(20) DEFAULT 'medium',
    details        JSON        DEFAULT (JSON_OBJECT()),
    screenshot_url VARCHAR(500),
    timestamp      DATETIME    DEFAULT CURRENT_TIMESTAMP,
    CHECK (event_type IN ('tab_switch','fullscreen_exit','copy_attempt','paste_attempt','right_click','devtools_open','face_missing','multiple_faces','phone_detected','noise_spike','test_start','test_submit','test_terminate','keyboard_shortcut_blocked','idle_detected')),
    CHECK (severity IN ('low','medium','high','critical')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
);

CREATE INDEX idx_proctor_logs_user_test  ON proctor_logs(user_id, test_id);
CREATE INDEX idx_proctor_logs_event_type ON proctor_logs(event_type);
CREATE INDEX idx_proctor_logs_timestamp  ON proctor_logs(timestamp);

-- ============================================================
-- 10. SUSPICIOUS_ACTIVITIES
-- ============================================================
CREATE TABLE IF NOT EXISTS suspicious_activities (
    id                    CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id               CHAR(36),
    test_id               CHAR(36),
    suspicion_score       INT        DEFAULT 0,
    tab_switches          INT        DEFAULT 0,
    fullscreen_exits      INT        DEFAULT 0,
    copy_attempts         INT        DEFAULT 0,
    face_missing_events   INT        DEFAULT 0,
    multiple_face_events  INT        DEFAULT 0,
    noise_spike_events    INT        DEFAULT 0,
    devtools_opens        INT        DEFAULT 0,
    phone_detected_events INT        DEFAULT 0,
    risk_level            VARCHAR(20) DEFAULT 'low',
    flagged_for_review    TINYINT(1) DEFAULT 0,
    updated_at            DATETIME   DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_suspicious_user_test (user_id, test_id),
    CHECK (risk_level IN ('low','medium','high','critical')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
);

CREATE INDEX idx_suspicious_activities_test    ON suspicious_activities(test_id);
CREATE INDEX idx_suspicious_activities_score   ON suspicious_activities(suspicion_score);
CREATE INDEX idx_suspicious_activities_flagged ON suspicious_activities(flagged_for_review);

-- ============================================================
-- 11. NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id         CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id    CHAR(36),
    type       VARCHAR(50) NOT NULL,
    title      VARCHAR(255) NOT NULL,
    message    TEXT        NOT NULL,
    is_read    TINYINT(1)  DEFAULT 0,
    action_url VARCHAR(500),
    created_at DATETIME    DEFAULT CURRENT_TIMESTAMP,
    CHECK (type IN ('test_assigned','test_reminder','result_ready','warning','system')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);

-- ============================================================
-- 12. CODING_LANGUAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS coding_languages (
    id             CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    name           VARCHAR(100) NOT NULL,
    slug           VARCHAR(100) UNIQUE NOT NULL,
    file_extension VARCHAR(10)  NOT NULL,
    piston_language VARCHAR(100) NOT NULL,
    piston_version VARCHAR(50),
    is_active      TINYINT(1)   DEFAULT 1,
    created_at     DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- 13. PROBLEM_TEST_CASES
-- ============================================================
CREATE TABLE IF NOT EXISTS problem_test_cases (
    id              CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    question_id     CHAR(36)   NOT NULL,
    input           TEXT        NOT NULL,
    expected_output TEXT        NOT NULL,
    is_hidden       TINYINT(1)  DEFAULT 0,
    case_order      INT         DEFAULT 1,
    created_at      DATETIME    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE INDEX idx_problem_test_cases_question ON problem_test_cases(question_id);
CREATE INDEX idx_problem_test_cases_hidden   ON problem_test_cases(is_hidden);

-- ============================================================
-- 14. CODE_DRAFTS
-- ============================================================
CREATE TABLE IF NOT EXISTS code_drafts (
    id           CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id      CHAR(36)    NOT NULL,
    question_id  CHAR(36),
    test_id      CHAR(36),
    language     VARCHAR(50) NOT NULL,
    code         LONGTEXT    NOT NULL,
    created_at   DATETIME    DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE SET NULL,
    FOREIGN KEY (test_id)     REFERENCES tests(id) ON DELETE SET NULL
);

CREATE INDEX idx_code_drafts_user ON code_drafts(user_id);

-- ============================================================
-- 15. LEADERBOARD
-- ============================================================
CREATE TABLE IF NOT EXISTS leaderboard (
    id         CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    test_id    CHAR(36),
    contest_id CHAR(36),
    user_id    CHAR(36)   NOT NULL,
    score      INT        DEFAULT 0,
    rank       INT        DEFAULT 0,
    ranking    INT        DEFAULT 0,
    penalty_minutes INT   DEFAULT 0,
    problems_solved INT   DEFAULT 0,
    last_submission DATETIME,
    updated_at DATETIME   DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_leaderboard_test_user (test_id, user_id),
    UNIQUE KEY uq_leaderboard_contest_user (contest_id, user_id)
);

CREATE INDEX idx_leaderboard_test ON leaderboard(test_id);
CREATE INDEX idx_leaderboard_contest ON leaderboard(contest_id);
CREATE INDEX idx_leaderboard_score ON leaderboard(score DESC);

-- ============================================================
-- 16. PLAGIARISM_REPORTS
-- ============================================================
CREATE TABLE IF NOT EXISTS plagiarism_reports (
    id                CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    submission_id     CHAR(36)    NOT NULL,
    reported_by       CHAR(36),
    similarity_score  DECIMAL(5,2) DEFAULT 0,
    status            VARCHAR(50) DEFAULT 'pending',
    details           TEXT,
    created_at        DATETIME    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (reported_by)   REFERENCES admins(id) ON DELETE SET NULL,
    CHECK (status IN ('pending','reviewed','dismissed'))
);

CREATE INDEX idx_plagiarism_reports_submission ON plagiarism_reports(submission_id);

-- ============================================================
-- 17. CONTESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS contests (
    id                    CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    title                 VARCHAR(500) NOT NULL,
    description           TEXT,
    type                  VARCHAR(50)  DEFAULT 'programming',
    format                VARCHAR(50)  DEFAULT 'icpc',
    start_time            DATETIME     NOT NULL,
    end_time              DATETIME     NOT NULL,
    duration_minutes      INT          NOT NULL DEFAULT 120,
    max_participants      INT          DEFAULT 1000,
    current_participants  INT          DEFAULT 0,
    rules_text            TEXT,
    scoring_type          VARCHAR(50)  DEFAULT 'standard',
    registration_deadline DATETIME,
    is_published          TINYINT(1)   DEFAULT 0,
    status                VARCHAR(30)  DEFAULT 'draft',
    created_by            CHAR(36),
    created_at            DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE INDEX idx_contests_published ON contests(is_published);
CREATE INDEX idx_contests_status ON contests(status);
CREATE INDEX idx_contests_start_time ON contests(start_time);

-- ============================================================
-- 18. CONTEST_PROBLEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS contest_problems (
    id              CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id      CHAR(36)    NOT NULL,
    question_id     CHAR(36)    NOT NULL,
    problem_code    VARCHAR(30) NOT NULL,
    problem_order   INT         DEFAULT 1,
    points          INT         DEFAULT 100,
    time_limit_sec  INT         DEFAULT 2,
    memory_limit_mb INT         DEFAULT 256,
    created_at      DATETIME    DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_contest_problem (contest_id, question_id),
    UNIQUE KEY uq_contest_problem_code (contest_id, problem_code),
    FOREIGN KEY (contest_id) REFERENCES contests(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE INDEX idx_contest_problems_contest ON contest_problems(contest_id);

-- ============================================================
-- 19. CONTEST_REGISTRATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS contest_registrations (
    id             CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id     CHAR(36)   NOT NULL,
    user_id        CHAR(36)   NOT NULL,
    status         VARCHAR(30) DEFAULT 'registered',
    final_rank     INT,
    final_score    INT        DEFAULT 0,
    final_time     INT        DEFAULT 0,
    registered_at  DATETIME   DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_contest_registration (contest_id, user_id),
    FOREIGN KEY (contest_id) REFERENCES contests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_contest_registrations_contest ON contest_registrations(contest_id);

-- ============================================================
-- 20. CONTEST_SUBMISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS contest_submissions (
    id             CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id     CHAR(36)    NOT NULL,
    user_id        CHAR(36)    NOT NULL,
    problem_id     CHAR(36)    NOT NULL,
    language       VARCHAR(50) NOT NULL,
    source_code    LONGTEXT    NOT NULL,
    verdict        VARCHAR(30) DEFAULT 'pending',
    execution_time INT,
    memory_used_kb INT,
    score_earned   INT         DEFAULT 0,
    submitted_at   DATETIME    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contest_id) REFERENCES contests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_contest_submissions_contest_user ON contest_submissions(contest_id, user_id);
CREATE INDEX idx_contest_submissions_problem ON contest_submissions(problem_id);

-- ============================================================
-- 21. USER_STATISTICS
-- ============================================================
CREATE TABLE IF NOT EXISTS user_statistics (
    id                    CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id               CHAR(36)   NOT NULL,
    current_rating        INT        DEFAULT 1200,
    max_rating            INT        DEFAULT 1200,
    total_problems_solved INT        DEFAULT 0,
    accepted_submissions  INT        DEFAULT 0,
    total_contest_points  INT        DEFAULT 0,
    contests_participated INT        DEFAULT 0,
    last_submission_at    DATETIME,
    created_at            DATETIME   DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME   DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_statistics_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- 12. SESSIONS (For Single-Session Management)
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
    id            CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id       CHAR(36),
    admin_id      CHAR(36),
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address    VARCHAR(45),
    user_agent    TEXT,
    is_active     TINYINT(1)   DEFAULT 1,
    created_at    DATETIME     DEFAULT CURRENT_TIMESTAMP,
    expires_at    DATETIME     NOT NULL,
    CHECK (user_id IS NOT NULL OR admin_id IS NOT NULL),
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user  ON sessions(user_id);
CREATE INDEX idx_sessions_admin ON sessions(admin_id);
CREATE INDEX idx_sessions_token ON sessions(session_token);
CREATE INDEX idx_sessions_active ON sessions(is_active);

-- ============================================================
-- DEFAULT ADMIN USER  (password: Admin@123)
-- ============================================================
INSERT IGNORE INTO admins (id, full_name, email, password_hash, role)
VALUES (
    UUID(),
    'Exposys Admin',
    'admin@exposysdatalabs.com',
    '$2b$12$nd1Jm3hTMv9gv./46atOmuDRdO1zjVcIExCBeveSp4IkGlV1d1.de',
    'super_admin'
);
