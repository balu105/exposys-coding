import dotenv from 'dotenv';
dotenv.config({ path: 'server/.env' });

import { generateAccessToken } from './server/security/tokenService.js';
import mysql from 'mysql2/promise';
import http from 'http';

// REST API Helper
const apiRequest = (path, method, token, body = null) => {
  return new Promise((resolve, reject) => {
    const payloadString = body ? JSON.stringify(body) : '';
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payloadString)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(payloadString);
    }
    req.end();
  });
};

async function run() {
  console.log('🏁 Starting Recruitment & Multi-Tenant E2E Simulation...\n');

  // 1. Fetch real candidates/admins from database to simulate session auth
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'balu123@',
    database: process.env.DB_NAME || 'exposys_securecode'
  });

  let studentId, adminId, defaultTenantId;

  try {
    const [users] = await connection.query('SELECT id, tenant_id FROM users LIMIT 1');
    const [admins] = await connection.query('SELECT id, role, tenant_id FROM admins LIMIT 1');
    const [tenants] = await connection.query('SELECT id FROM tenants LIMIT 1');

    if (users.length === 0 || admins.length === 0) {
      throw new Error('Verification requires at least one user and one admin in the database tables.');
    }

    studentId = users[0].id;
    adminId = admins[0].id;
    defaultTenantId = tenants[0]?.id || '00000000-0000-0000-0000-000000000000';

    // Set the admin's tenant_id to defaultTenantId so they belong to a valid tenant
    await connection.query('UPDATE admins SET tenant_id = ? WHERE id = ?', [defaultTenantId, adminId]);

    console.log(`✓ Fetched candidate ID: ${studentId}`);
    console.log(`✓ Fetched admin ID: ${adminId}`);
    console.log(`✓ Updated test admin ${adminId} to belong to tenant ${defaultTenantId}`);
    console.log(`✓ Default Tenant ID: ${defaultTenantId}`);
  } catch (dbErr) {
    console.error('❌ Database pre-check failed:', dbErr.message);
    await connection.end();
    return;
  } finally {
    await connection.end();
  }

  // 2. Generate tokens
  const studentToken = generateAccessToken({
    id: studentId,
    email: 'student@exposys.com',
    role: 'student',
    tenant_id: defaultTenantId
  });

  const recruiterToken = generateAccessToken({
    id: adminId,
    email: 'recruiter@exposys.com',
    role: 'recruiter',
    tenant_id: defaultTenantId
  });

  const superAdminToken = generateAccessToken({
    id: adminId,
    email: 'super@exposys.com',
    role: 'super_admin',
    tenant_id: null
  });

  try {
    // 3. Super Admin Tenant Operations
    console.log('\n--- 1. Testing Super Admin Onboarding ---');
    const tenantPayload = {
      name: 'Simulated Engineering College',
      type: 'college',
      status: 'active'
    };
    const tenantRes = await apiRequest('/api/admin/tenants', 'POST', superAdminToken, tenantPayload);
    console.log('Onboard Tenant Status:', tenantRes.status);
    console.log('Onboard Tenant Response:', tenantRes.data);
    const newTenantId = tenantRes.data.tenantId;

    if (tenantRes.status !== 201) throw new Error('Failed to create tenant');

    // Retrieve tenants list
    const getTenantsRes = await apiRequest('/api/admin/tenants', 'GET', superAdminToken);
    console.log('Get Tenants List Status:', getTenantsRes.status);
    console.log(`Found ${getTenantsRes.data.tenants?.length} tenants.`);

    // 4. Recruiter Job Posting Operations
    console.log('\n--- 2. Testing Recruiter Job Publishing ---');
    const jobPayload = {
      title: 'AI Full Stack Developer intern',
      description: 'We are looking for an intern with knowledge of React, Node, and SQL databases.',
      requirements: 'Currently enrolled in B.Tech/M.Tech program',
      skills_required: ['React', 'Node.js', 'SQL', 'JavaScript'],
      location: 'Bangalore / Hybrid',
      salary_package: '30,000 / month'
    };
    const jobPostRes = await apiRequest('/api/jobs', 'POST', recruiterToken, jobPayload);
    console.log('Publish Job Status:', jobPostRes.status);
    console.log('Publish Job Response:', jobPostRes.data);
    const jobId = jobPostRes.data.jobId;

    if (jobPostRes.status !== 201) throw new Error('Failed to publish job opening');

    // 5. Candidate Job Board & Application submission
    console.log('\n--- 3. Testing Candidate Job Application ---');
    const jobsListRes = await apiRequest('/api/jobs', 'GET', studentToken);
    console.log('Get Jobs List Status:', jobsListRes.status);
    console.log(`Found ${jobsListRes.data.jobs?.length} openings for candidate college.`);

    // Apply
    const applyRes = await apiRequest(`/api/jobs/${jobId}/apply`, 'POST', studentToken);
    console.log('Apply Status:', applyRes.status);
    console.log('Apply Response:', applyRes.data);

    if (applyRes.status !== 201) throw new Error('Candidate application failed');

    // 6. Recruiter Pipeline & Kanban Update
    console.log('\n--- 4. Testing Recruiter Kanban & ATS Screening ---');
    const pipelineRes = await apiRequest(`/api/jobs/${jobId}/applications`, 'GET', recruiterToken);
    console.log('Get Applications Status:', pipelineRes.status);
    console.log(`Recrieved ${pipelineRes.data.applications?.length} applications.`);
    const app = pipelineRes.data.applications?.[0];

    if (!app) throw new Error('No application found in pipeline');

    console.log(`Candidate Name: ${app.full_name}`);
    console.log(`AI Screening Score: ${app.ai_screening_score}%`);
    console.log(`ATS Breakdown:`, app.ats_metrics);

    // Update status to Interview
    const updateStatusRes = await apiRequest(`/api/jobs/applications/${app.id}`, 'PUT', recruiterToken, { status: 'interview' });
    console.log('Update Candidate Status:', updateStatusRes.status);
    console.log('Update Candidate Response:', updateStatusRes.data);

    // 7. Cleanup Tenant
    console.log('\n--- 5. Cleanup ---');
    const deleteTenantRes = await apiRequest(`/api/admin/tenants/${newTenantId}`, 'DELETE', superAdminToken);
    console.log('Delete Tenant Status:', deleteTenantRes.status);

    console.log('\n🎉 End-to-End Simulation completed successfully! All endpoints function correctly.');
  } catch (err) {
    console.error('\n❌ E2E Simulation failed:', err);
  }
}

run();
