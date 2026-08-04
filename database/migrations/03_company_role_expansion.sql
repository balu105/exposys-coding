-- ─────────────────────────────────────────────────────────────
-- COMPANY CAMPUS RECRUITMENT MANAGEMENT SYSTEM (CRMS)
-- ─────────────────────────────────────────────────────────────

USE exposys_securecode;

-- 1. Campus Hiring Drives
CREATE TABLE IF NOT EXISTS campus_drives (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    hiring_type ENUM('on_campus', 'pool_campus', 'off_campus') DEFAULT 'on_campus',
    internship_fulltime ENUM('internship', 'full_time', 'intern_to_fte') DEFAULT 'full_time',
    passing_year INT NOT NULL,
    min_cgpa DECIMAL(3,2) NOT NULL,
    allowed_backlogs INT DEFAULT 0,
    salary_package VARCHAR(100) NOT NULL,
    registration_start DATETIME NOT NULL,
    registration_end DATETIME NOT NULL,
    assessment_schedule DATETIME,
    interview_schedule DATETIME,
    offer_release_date DATETIME,
    status ENUM('draft', 'active', 'paused', 'closed', 'archived') DEFAULT 'draft',
    archived TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 2. Target Colleges Mapping for Drives
CREATE TABLE IF NOT EXISTS drive_colleges (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) NOT NULL,
    college_tenant_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (college_tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE KEY uq_drive_college (drive_id, college_tenant_id)
);

-- 3. Workflow Registry for Drives
CREATE TABLE IF NOT EXISTS drive_workflows (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE
);

-- 4. Workflow Rounds (Configurable Sequences)
CREATE TABLE IF NOT EXISTS drive_workflow_rounds (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    workflow_id VARCHAR(36) NOT NULL,
    round_type VARCHAR(100) NOT NULL, -- e.g. resume_screening, mcq_assessment, ai_interview, etc.
    sequence_order INT NOT NULL,
    is_enabled TINYINT(1) DEFAULT 1,
    config JSON DEFAULT NULL, -- round limits, question count, parameter weights
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (workflow_id) REFERENCES drive_workflows(id) ON DELETE CASCADE,
    INDEX idx_workflow_sequence (workflow_id, sequence_order)
);

-- 5. Resume Screening Validation Rules
CREATE TABLE IF NOT EXISTS drive_resume_rules (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) UNIQUE NOT NULL,
    screening_mode ENUM('ai', 'manual', 'hybrid') DEFAULT 'manual',
    min_cgpa DECIMAL(3,2),
    skills JSON DEFAULT NULL, -- array of keywords/skills
    projects_count INT DEFAULT 0,
    experience_months INT DEFAULT 0,
    keywords JSON DEFAULT NULL,
    min_ats_score INT DEFAULT 0,
    min_ai_score INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE
);

-- 6. Online Assessment Templates
CREATE TABLE IF NOT EXISTS drive_assessment_templates (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    round_id VARCHAR(36) NOT NULL,
    test_id CHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (round_id) REFERENCES drive_workflow_rounds(id) ON DELETE CASCADE,
    FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
);

-- 7. AI Interview Configurations
CREATE TABLE IF NOT EXISTS drive_interview_configurations (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    round_id VARCHAR(36) NOT NULL,
    interview_type VARCHAR(50) DEFAULT 'mixed',
    question_count INT DEFAULT 5,
    duration_minutes INT DEFAULT 15,
    difficulty VARCHAR(50) DEFAULT 'medium',
    language VARCHAR(50) DEFAULT 'english',
    eval_parameters JSON DEFAULT NULL, -- communication, confidence, grammar, eye contact weights
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (round_id) REFERENCES drive_workflow_rounds(id) ON DELETE CASCADE
);

-- 8. Candidate Recruitment Pipeline State
CREATE TABLE IF NOT EXISTS drive_candidate_pipeline (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    current_round_index INT DEFAULT 0, -- sequence_order currently on
    status ENUM('registered', 'in_progress', 'promoted', 'rejected', 'hold', 'offered', 'joined') DEFAULT 'registered',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY uq_drive_student (drive_id, student_id)
);

-- 9. Candidate Round Evaluation Results
CREATE TABLE IF NOT EXISTS drive_round_results (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    pipeline_id VARCHAR(36) NOT NULL,
    round_id VARCHAR(36) NOT NULL,
    score DECIMAL(5,2) DEFAULT NULL,
    status ENUM('pending', 'completed', 'passed', 'failed', 'hold', 'cheating_flagged') DEFAULT 'pending',
    remarks TEXT,
    recruiter_notes TEXT,
    cheating_alerts JSON DEFAULT NULL, -- anti-cheating detections
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pipeline_id) REFERENCES drive_candidate_pipeline(id) ON DELETE CASCADE,
    FOREIGN KEY (round_id) REFERENCES drive_workflow_rounds(id) ON DELETE CASCADE,
    UNIQUE KEY uq_pipeline_round (pipeline_id, round_id)
);

-- 10. Direct Enriched Offers Issued by Drives
CREATE TABLE IF NOT EXISTS drive_offers (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    ctc VARCHAR(100) NOT NULL,
    location VARCHAR(150),
    joining_date DATE,
    status ENUM('pending', 'accepted', 'declined', 'expired') DEFAULT 'pending',
    document_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY uq_drive_offer_student (drive_id, student_id)
);
