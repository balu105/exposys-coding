-- ============================================================
-- ENTERPRISE FEATURES SCHEMA EXPANSION
-- ============================================================

USE exposys_securecode;

-- ============================================================
-- 1. CONTESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS contests (
    id                    CHAR(36)      NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    title                 VARCHAR(500)  NOT NULL,
    description           TEXT,
    type                  VARCHAR(50)   DEFAULT 'programming',
    format                VARCHAR(50)   DEFAULT 'icpc',
    status                VARCHAR(30)   DEFAULT 'scheduled',
    start_time            DATETIME      NOT NULL,
    end_time              DATETIME      NOT NULL,
    duration_minutes      INT,
    registration_deadline DATETIME,
    max_participants      INT,
    current_participants  INT           DEFAULT 0,
    rules_text            TEXT,
    scoring_type          VARCHAR(50)   DEFAULT 'standard',
    freeze_time_minutes   INT,
    is_public             TINYINT(1)    DEFAULT 0,
    created_by            CHAR(36),
    created_at            DATETIME      DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CHECK (status IN ('scheduled', 'ongoing', 'completed', 'cancelled')),
    CHECK (format IN ('icpc', 'codeforces', 'atcoder', 'custom')),
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL,
    INDEX idx_contests_start (start_time),
    INDEX idx_contests_status (status)
);

-- ============================================================
-- 2. CONTEST_PROBLEMS (Many-to-Many with custom settings)
-- ============================================================
CREATE TABLE IF NOT EXISTS contest_problems (
    id              CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id      CHAR(36),
    question_id     CHAR(36),
    problem_code    VARCHAR(10),
    problem_order   INT      DEFAULT 1,
    points          INT      DEFAULT 100,
    time_limit_sec  INT      DEFAULT 2,
    memory_limit_mb INT      DEFAULT 256,
    is_visible      TINYINT(1) DEFAULT 1,
    UNIQUE KEY uq_contest_problem (contest_id, question_id),
    FOREIGN KEY (contest_id)  REFERENCES contests(id)  ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    INDEX idx_contest_problems_contest (contest_id)
);

-- ============================================================
-- 3. CONTEST_REGISTRATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS contest_registrations (
    id            CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id    CHAR(36),
    user_id       CHAR(36),
    registration_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    final_rank    INT,
    final_score   INT,
    final_time    INT,
    status        VARCHAR(30) DEFAULT 'participated',
    CHECK (status IN ('registered', 'participated', 'disqualified', 'withdrew')),
    UNIQUE KEY uq_contest_user (contest_id, user_id),
    FOREIGN KEY (contest_id) REFERENCES contests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    INDEX idx_contest_registrations_contest (contest_id),
    INDEX idx_contest_registrations_user (user_id)
);

-- ============================================================
-- 4. LEADERBOARD (Denormalized for performance)
-- ============================================================
CREATE TABLE IF NOT EXISTS leaderboard (
    id              CHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id      CHAR(36),
    user_id         CHAR(36),
    `rank`          INT,
    score           INT,
    penalty_minutes INT,
    problems_solved INT,
    last_submission DATETIME,
    global_rank     INT,
    global_score    INT,
    rating_change   INT,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_leaderboard (contest_id, user_id),
    FOREIGN KEY (contest_id) REFERENCES contests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    INDEX idx_leaderboard_rank (`rank`),
    INDEX idx_leaderboard_score (score DESC)
);

-- ============================================================
-- 5. CONTEST_SUBMISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS contest_submissions (
    id             CHAR(36)    NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id     CHAR(36),
    user_id        CHAR(36),
    problem_id     CHAR(36),
    language       VARCHAR(50) NOT NULL,
    source_code    LONGTEXT,
    verdict        VARCHAR(30),
    execution_time INT,
    memory_used    INT,
    score_earned   INT,
    submitted_at   DATETIME    DEFAULT CURRENT_TIMESTAMP,
    CHECK (verdict IN ('pending', 'accepted', 'wrong_answer', 'time_limit', 'memory_limit', 'runtime_error', 'compile_error')),
    FOREIGN KEY (contest_id)  REFERENCES contests(id)    ON DELETE CASCADE,
    FOREIGN KEY (user_id)     REFERENCES users(id)       ON DELETE CASCADE,
    FOREIGN KEY (problem_id)  REFERENCES questions(id)   ON DELETE CASCADE,
    INDEX idx_contest_submissions_user (user_id),
    INDEX idx_contest_submissions_verdict (verdict),
    INDEX idx_contest_submissions_submitted (submitted_at)
);

-- ============================================================
-- 6. CODE_SIMILARITY_REPORTS (Plagiarism Detection)
-- ============================================================
CREATE TABLE IF NOT EXISTS code_similarity_reports (
    id              CHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    contest_id      CHAR(36),
    problem_id      CHAR(36),
    user1_id        CHAR(36),
    user2_id        CHAR(36),
    submission1_id  CHAR(36),
    submission2_id  CHAR(36),
    similarity_score DECIMAL(5,2),
    structural_sim  DECIMAL(5,2),
    token_sim       DECIMAL(5,2),
    match_count     INT,
    status          VARCHAR(30) DEFAULT 'pending',
    report_text     TEXT,
    reviewed_by     CHAR(36),
    reviewed_at     DATETIME,
    flagged_at      DATETIME    DEFAULT CURRENT_TIMESTAMP,
    CHECK (status IN ('pending', 'reviewed', 'dismissed', 'flagged')),
    FOREIGN KEY (contest_id)    REFERENCES contests(id)      ON DELETE SET NULL,
    FOREIGN KEY (problem_id)    REFERENCES questions(id)     ON DELETE SET NULL,
    FOREIGN KEY (user1_id)      REFERENCES users(id)         ON DELETE CASCADE,
    FOREIGN KEY (user2_id)      REFERENCES users(id)         ON DELETE CASCADE,
    FOREIGN KEY (submission1_id) REFERENCES submissions(id)   ON DELETE CASCADE,
    FOREIGN KEY (submission2_id) REFERENCES submissions(id)   ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by)   REFERENCES admins(id)        ON DELETE SET NULL,
    INDEX idx_similarity_score (similarity_score DESC),
    INDEX idx_similarity_status (status),
    INDEX idx_similarity_flagged (flagged_at)
);

-- ============================================================
-- 7. CODE_SNIPPETS (For plagiarism detection analysis)
-- ============================================================
CREATE TABLE IF NOT EXISTS code_snippets (
    id              CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    submission_id   CHAR(36),
    problem_id      CHAR(36),
    snippet_hash    VARCHAR(64),
    snippet_tokens  JSON,
    ast_structure   JSON,
    language        VARCHAR(50),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id)   ON DELETE CASCADE,
    FOREIGN KEY (problem_id)    REFERENCES questions(id)     ON DELETE CASCADE,
    INDEX idx_code_snippets_hash (snippet_hash),
    INDEX idx_code_snippets_submission (submission_id)
);

-- ============================================================
-- 8. EXECUTION_METRICS (For monitoring and analytics)
-- ============================================================
CREATE TABLE IF NOT EXISTS execution_metrics (
    id                 CHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    submission_id      CHAR(36),
    execution_time_ms  INT,
    memory_used_kb     INT,
    cpu_usage_percent  DECIMAL(5,2),
    total_instructions INT,
    cache_misses       INT,
    branch_mispredicts INT,
    compilation_time_ms INT,
    recorded_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    INDEX idx_metrics_submission (submission_id),
    INDEX idx_metrics_recorded (recorded_at)
);

-- ============================================================
-- 9. USER_STATISTICS (Denormalized for analytics)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_statistics (
    id                      CHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id                 CHAR(36) UNIQUE,
    total_submissions       INT DEFAULT 0,
    accepted_submissions    INT DEFAULT 0,
    wrong_answer_count      INT DEFAULT 0,
    runtime_error_count     INT DEFAULT 0,
    time_limit_count       INT DEFAULT 0,
    compile_error_count     INT DEFAULT 0,
    contests_participated   INT DEFAULT 0,
    best_contest_rank       INT,
    average_contest_rank    DECIMAL(8,2),
    current_rating          INT DEFAULT 1200,
    max_rating              INT DEFAULT 1200,
    total_problems_solved   INT DEFAULT 0,
    easy_solved             INT DEFAULT 0,
    medium_solved           INT DEFAULT 0,
    hard_solved             INT DEFAULT 0,
    total_contest_points    INT DEFAULT 0,
    last_submission_at      DATETIME,
    created_at              DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_stats_rating (current_rating DESC),
    INDEX idx_user_stats_solved (total_problems_solved DESC)
);

-- ============================================================
-- 10. DISCUSSION_TOPICS (Community features)
-- ============================================================
CREATE TABLE IF NOT EXISTS discussion_topics (
    id              CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    problem_id      CHAR(36),
    contest_id      CHAR(36),
    created_by      CHAR(36),
    title           VARCHAR(500) NOT NULL,
    content         TEXT,
    reply_count     INT DEFAULT 0,
    view_count      INT DEFAULT 0,
    upvote_count    INT DEFAULT 0,
    is_pinned       TINYINT(1) DEFAULT 0,
    is_locked       TINYINT(1) DEFAULT 0,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES questions(id) ON DELETE CASCADE,
    FOREIGN KEY (contest_id) REFERENCES contests(id)  ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id)     ON DELETE CASCADE,
    INDEX idx_discussion_problem (problem_id),
    INDEX idx_discussion_created (created_at DESC)
);

-- ============================================================
-- 11. DISCUSSION_REPLIES
-- ============================================================
CREATE TABLE IF NOT EXISTS discussion_replies (
    id                CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    topic_id          CHAR(36),
    created_by        CHAR(36),
    content           TEXT,
    upvote_count      INT DEFAULT 0,
    is_accepted_answer TINYINT(1) DEFAULT 0,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (topic_id)   REFERENCES discussion_topics(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id)            ON DELETE CASCADE,
    INDEX idx_replies_topic (topic_id),
    INDEX idx_replies_created (created_at)
);

-- ============================================================
-- 12. PROBLEM_EDITORIALS (Solutions and editorials)
-- ============================================================
CREATE TABLE IF NOT EXISTS problem_editorials (
    id              CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    problem_id      CHAR(36),
    title           VARCHAR(500) NOT NULL,
    content         TEXT,
    difficulty      VARCHAR(20),
    approach        TEXT,
    time_complexity VARCHAR(50),
    space_complexity VARCHAR(50),
    sample_solution TEXT,
    author_id       CHAR(36),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES questions(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id)  REFERENCES admins(id)    ON DELETE SET NULL,
    INDEX idx_editorial_problem (problem_id)
);

-- ============================================================
-- 13. BADGE_DEFINITIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS badge_definitions (
    id              CHAR(36)   NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    name            VARCHAR(100) NOT NULL UNIQUE,
    description     VARCHAR(500),
    icon_url        VARCHAR(500),
    rarity          VARCHAR(20), -- common, rare, epic, legendary
    criteria        JSON,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 14. USER_BADGES (Many-to-Many)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_badges (
    id          CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    user_id     CHAR(36),
    badge_id    CHAR(36),
    earned_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_badge (user_id, badge_id),
    FOREIGN KEY (user_id)  REFERENCES users(id)            ON DELETE CASCADE,
    FOREIGN KEY (badge_id) REFERENCES badge_definitions(id) ON DELETE CASCADE,
    INDEX idx_user_badges (user_id)
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================
ALTER TABLE submissions ADD INDEX idx_sub_created (submitted_at DESC);
ALTER TABLE contest_submissions ADD INDEX idx_contest_sub_problem (problem_id);
ALTER TABLE leaderboard ADD INDEX idx_leaderboard_updated (updated_at DESC);
