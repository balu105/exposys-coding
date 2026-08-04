-- ============================================================
-- ROW-LEVEL SECURITY & TENANT ISOLATION POLICIES (PostgreSQL)
-- ============================================================

-- 1. Enable RLS on core tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

-- 2. Create policy for Users Table
-- Restricts candidates and administrators to seeing rows matching their current tenant session context.
CREATE POLICY user_tenant_isolation_policy ON users
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant_id', true));

-- 3. Create policy for Jobs Table
CREATE POLICY job_tenant_isolation_policy ON jobs
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant_id', true));

-- 4. Create policy for Job Applications Table
CREATE POLICY application_tenant_isolation_policy ON job_applications
    FOR ALL
    USING (
        job_id IN (SELECT id FROM jobs WHERE tenant_id = current_setting('app.current_tenant_id', true)) OR
        student_id IN (SELECT id FROM users WHERE tenant_id = current_setting('app.current_tenant_id', true))
    );

-- 5. Create policy for Submissions Table
CREATE POLICY submission_tenant_isolation_policy ON submissions
    FOR ALL
    USING (user_id IN (SELECT id FROM users WHERE tenant_id = current_setting('app.current_tenant_id', true)));
