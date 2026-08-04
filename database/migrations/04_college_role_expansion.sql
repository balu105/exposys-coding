-- ─────────────────────────────────────────────────────────────
-- COLLEGE TRAINING & PLACEMENT OFFICE (TPO) WORKSPACE TABLES
-- ─────────────────────────────────────────────────────────────

USE exposys_securecode;

-- 1. College Hiring Drive Invitations
CREATE TABLE IF NOT EXISTS college_drive_invitations (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) NOT NULL,
    college_tenant_id VARCHAR(36) NOT NULL,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (college_tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE KEY uq_drive_invitation (drive_id, college_tenant_id)
);

-- 2. Student Drive Approvals (Screening)
CREATE TABLE IF NOT EXISTS student_drive_approvals (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    eligibility_status ENUM('eligible', 'manual_approved', 'disqualified') DEFAULT 'eligible',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY uq_student_drive_approval (drive_id, student_id)
);

-- 3. Student Nominations
CREATE TABLE IF NOT EXISTS student_nominations (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    drive_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    nomination_status ENUM('pending', 'approved', 'withdrawn') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES campus_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY uq_student_nomination (drive_id, student_id)
);

-- 4. Practice Assessments
CREATE TABLE IF NOT EXISTS practice_assessments (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    college_tenant_id VARCHAR(36) NOT NULL,
    test_id CHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    type ENUM('mcq', 'coding', 'sql', 'aptitude', 'english', 'mock_ai') DEFAULT 'coding',
    is_mandatory TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (college_tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
);

-- 5. Practice Results
CREATE TABLE IF NOT EXISTS practice_results (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    practice_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    score DECIMAL(5,2) DEFAULT NULL,
    status ENUM('pending', 'completed', 'passed', 'failed') DEFAULT 'completed',
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (practice_id) REFERENCES practice_assessments(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY uq_student_practice (practice_id, student_id)
);

-- 6. College Settings
CREATE TABLE IF NOT EXISTS college_settings (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    college_tenant_id VARCHAR(36) UNIQUE NOT NULL,
    default_min_cgpa DECIMAL(3,2) DEFAULT 6.0,
    default_max_backlogs INT DEFAULT 0,
    allowed_email_domains JSON DEFAULT NULL,
    notification_preferences JSON DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (college_tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
