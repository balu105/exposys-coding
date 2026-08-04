import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env variables
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const run = async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'balu123@',
    database: process.env.DB_NAME || 'exposys_securecode',
  });

  const SALT_ROUNDS = 12;

  // 1. Create College Tenant
  const collegeTenantId = 'test-college-id';
  await conn.query(`
    INSERT INTO tenants (id, name, type, status)
    VALUES (?, 'Exposys Engineering College', 'college', 'active')
    ON DUPLICATE KEY UPDATE name = VALUES(name), type = VALUES(type), status = VALUES(status)
  `, [collegeTenantId]);
  console.log('✓ College Tenant created/updated');

  // 2. Create College Admin Account
  const collegeAdminId = 'college-admin-id';
  const collegeEmail = 'college@exposys.com';
  const collegePassHash = await bcrypt.hash('college123', SALT_ROUNDS);
  await conn.query(`
    INSERT INTO admins (id, full_name, email, password_hash, role, tenant_id)
    VALUES (?, 'College Administrator', ?, ?, 'admin', ?)
    ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash), role = VALUES(role), tenant_id = VALUES(tenant_id)
  `, [collegeAdminId, collegeEmail, collegePassHash, collegeTenantId]);
  console.log('✓ College Admin Account created/updated: college@exposys.com / college123');

  // 3. Create Default Academic Year for College
  const academicYearId = 'test-academic-year-id';
  await conn.query(`
    INSERT INTO academic_years (id, tenant_id, year_name, status)
    VALUES (?, ?, '2025-2026', 'active')
    ON DUPLICATE KEY UPDATE year_name = VALUES(year_name), status = VALUES(status)
  `, [academicYearId, collegeTenantId]);
  console.log('✓ Academic Year created/updated');

  // 4. Create Default Department for College
  const departmentId = 'test-department-id';
  await conn.query(`
    INSERT INTO departments (id, tenant_id, name, code)
    VALUES (?, ?, 'Computer Science & Engineering', 'CSE')
    ON DUPLICATE KEY UPDATE name = VALUES(name), code = VALUES(code)
  `, [departmentId, collegeTenantId]);
  console.log('✓ Department created/updated');

  // 5. Create Company Tenant
  const companyTenantId = 'test-company-id';
  await conn.query(`
    INSERT INTO tenants (id, name, type, status)
    VALUES (?, 'Exposys Corporate Labs', 'company', 'active')
    ON DUPLICATE KEY UPDATE name = VALUES(name), type = VALUES(type), status = VALUES(status)
  `, [companyTenantId]);
  console.log('✓ Company Tenant created/updated');

  // 6. Create Company Admin Account
  const companyAdminId = 'company-admin-id';
  const companyEmail = 'company@exposys.com';
  const companyPassHash = await bcrypt.hash('company123', SALT_ROUNDS);
  await conn.query(`
    INSERT INTO admins (id, full_name, email, password_hash, role, tenant_id)
    VALUES (?, 'Company Recruiter Admin', ?, ?, 'admin', ?)
    ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash), role = VALUES(role), tenant_id = VALUES(tenant_id)
  `, [companyAdminId, companyEmail, companyPassHash, companyTenantId]);
  console.log('✓ Company Admin Account created/updated: company@exposys.com / company123');

  // 7. Create Default Company Profile entry
  const companyProfileId = 'test-company-profile-id';
  await conn.query(`
    INSERT INTO companies (id, tenant_id, name, industry, website)
    VALUES (?, ?, 'Exposys Corporate Labs', 'SaaS / Technology', 'https://exposysdatalabs.com')
    ON DUPLICATE KEY UPDATE name = VALUES(name), industry = VALUES(industry), website = VALUES(website)
  `, [companyProfileId, companyTenantId, companyTenantId]);
  console.log('✓ Company profile record created/updated');

  await conn.end();
  console.log('Seeding completed successfully!');
};

run().catch((error) => {
  console.error('Error seeding database:', error);
  process.exit(1);
});
