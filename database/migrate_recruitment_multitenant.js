import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../server/.env') });

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'balu123@',
    database: process.env.DB_NAME || 'exposys_securecode'
  });

  try {
    console.log('Starting multi-tenant campus recruitment migration...');

    // 1. Create tenants table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        name VARCHAR(150) NOT NULL,
        type ENUM('college', 'company') NOT NULL,
        status ENUM('active', 'suspended', 'trial') DEFAULT 'trial',
        settings JSON DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_tenant_type (type)
      )
    `);
    console.log('✓ Created/verified tenants table.');

    // 2. Add tenant_id to users
    const [userCols] = await connection.query("SHOW COLUMNS FROM users LIKE 'tenant_id'");
    if (userCols.length === 0) {
      await connection.query(`
        ALTER TABLE users 
        ADD COLUMN tenant_id VARCHAR(36) NULL,
        ADD COLUMN role VARCHAR(50) DEFAULT 'student'
      `);
      console.log('✓ Added tenant_id and role columns to users table.');
    }

    // 3. Add tenant_id to admins
    const [adminCols] = await connection.query("SHOW COLUMNS FROM admins LIKE 'tenant_id'");
    if (adminCols.length === 0) {
      await connection.query(`
        ALTER TABLE admins 
        ADD COLUMN tenant_id VARCHAR(36) NULL
      `);
      console.log('✓ Added tenant_id column to admins table.');
    }

    // 4. Create default tenant (if not exists) to backfill existing records
    const defaultTenantId = '00000000-0000-0000-0000-000000000000';
    const [existingDefault] = await connection.query("SELECT id FROM tenants WHERE id = ?", [defaultTenantId]);
    if (existingDefault.length === 0) {
      await connection.query(`
        INSERT INTO tenants (id, name, type, status)
        VALUES (?, 'Exposys Default College', 'college', 'active')
      `, [defaultTenantId]);
      console.log('✓ Created default campus tenant.');
    }

    // Backfill existing users with default tenant_id if null
    await connection.query("UPDATE users SET tenant_id = ? WHERE tenant_id IS NULL", [defaultTenantId]);
    console.log('✓ Backfilled existing candidate records with default campus tenant.');

    // 5. Add Foreign Key constraints
    try {
      await connection.query(`
        ALTER TABLE users 
        ADD CONSTRAINT fk_users_tenant 
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL
      `);
      console.log('✓ Added foreign key from users to tenants.');
    } catch (fkErr) {
      console.log('Constraint fk_users_tenant may already exist. Skipping.');
    }

    try {
      await connection.query(`
        ALTER TABLE admins 
        ADD CONSTRAINT fk_admins_tenant 
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL
      `);
      console.log('✓ Added foreign key from admins to tenants.');
    } catch (fkErr) {
      console.log('Constraint fk_admins_tenant may already exist. Skipping.');
    }

    // 6. Create jobs table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS jobs (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        tenant_id VARCHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        requirements TEXT,
        skills_required JSON DEFAULT NULL,
        eligibility_criteria JSON DEFAULT NULL,
        location VARCHAR(150),
        salary_package VARCHAR(100),
        status ENUM('draft', 'published', 'closed') DEFAULT 'draft',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
        INDEX idx_jobs_tenant (tenant_id),
        INDEX idx_jobs_status (status)
      )
    `);
    console.log('✓ Created/verified jobs table.');

    // 7. Create job_applications table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS job_applications (
        id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
        job_id VARCHAR(36) NOT NULL,
        student_id VARCHAR(36) NOT NULL,
        status ENUM('applied', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected') DEFAULT 'applied',
        ai_screening_score INT DEFAULT NULL,
        ats_metrics JSON DEFAULT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_job_student (job_id, student_id),
        FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_applications_job (job_id),
        INDEX idx_applications_student (student_id),
        INDEX idx_applications_status (status)
      )
    `);
    console.log('✓ Created/verified job_applications table.');

    console.log('Database migration successfully completed!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await connection.end();
  }
}

main();
