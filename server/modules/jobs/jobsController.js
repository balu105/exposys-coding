import { query } from '../../config/db.js';
import { v4 as uuidv4 } from 'uuid';
import { screenResume } from './resumeMatchingService.js';

export const createJob = async (req, res, next) => {
  try {
    const { title, description, requirements, skills_required, eligibility_criteria, location, salary_package } = req.body;
    const tenant_id = req.user.tenant_id;
    if (!title || !description) {
      return res.status(400).json({ message: 'Title and description are required' });
    }

    const id = uuidv4();
    await query(
      `INSERT INTO jobs (id, tenant_id, title, description, requirements, skills_required, eligibility_criteria, location, salary_package, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
      [
        id,
        tenant_id,
        title,
        description,
        requirements || null,
        JSON.stringify(skills_required || []),
        JSON.stringify(eligibility_criteria || {}),
        location || null,
        salary_package || null
      ]
    );
    res.status(201).json({ success: true, message: 'Job created successfully', jobId: id });
  } catch (err) {
    next(err);
  }
};

export const getJobs = async (req, res, next) => {
  try {
    const tenant_id = req.user.tenant_id;
    const { rows } = await query('SELECT * FROM jobs WHERE tenant_id = ? ORDER BY created_at DESC', [tenant_id]);
    res.json({ success: true, jobs: rows });
  } catch (err) {
    next(err);
  }
};

export const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tenant_id = req.user.tenant_id;
    const { rows } = await query('SELECT * FROM jobs WHERE id = ? AND tenant_id = ?', [id, tenant_id]);
    if (!rows[0]) {
      return res.status(404).json({ message: 'Job not found' });
    }
    res.json({ success: true, job: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const updateJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, requirements, skills_required, eligibility_criteria, location, salary_package, status } = req.body;
    const tenant_id = req.user.tenant_id;

    const { rows } = await query('SELECT id FROM jobs WHERE id = ? AND tenant_id = ?', [id, tenant_id]);
    if (!rows[0]) {
      return res.status(404).json({ message: 'Job not found or access denied' });
    }

    await query(
      `UPDATE jobs 
       SET title = ?, description = ?, requirements = ?, skills_required = ?, eligibility_criteria = ?, location = ?, salary_package = ?, status = ?
       WHERE id = ?`,
      [
        title,
        description,
        requirements,
        JSON.stringify(skills_required || []),
        JSON.stringify(eligibility_criteria || {}),
        location,
        salary_package,
        status || 'published',
        id
      ]
    );
    res.json({ success: true, message: 'Job updated successfully' });
  } catch (err) {
    next(err);
  }
};

export const deleteJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tenant_id = req.user.tenant_id;
    
    const { rows } = await query('SELECT id FROM jobs WHERE id = ? AND tenant_id = ?', [id, tenant_id]);
    if (!rows[0]) {
      return res.status(404).json({ message: 'Job not found or access denied' });
    }

    await query('DELETE FROM jobs WHERE id = ? AND tenant_id = ?', [id, tenant_id]);
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const applyJob = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const studentId = req.user.id;

    // Verify job exists
    const jobCheck = await query('SELECT * FROM jobs WHERE id = ?', [jobId]);
    const job = jobCheck.rows[0];
    if (!job) {
      return res.status(404).json({ message: 'Job posting not found' });
    }

    // Verify user hasn't already applied
    const appCheck = await query('SELECT id FROM job_applications WHERE job_id = ? AND student_id = ?', [jobId, studentId]);
    if (appCheck.rows[0]) {
      return res.status(409).json({ message: 'You have already applied to this job' });
    }

    // Fetch student profile details
    const studentCheck = await query('SELECT * FROM users WHERE id = ?', [studentId]);
    const student = studentCheck.rows[0];
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const id = uuidv4();
    
    // Call resume parser matcher
    const { aiScore, atsMetrics } = await screenResume(student, job);

    await query(
      `INSERT INTO job_applications (id, job_id, student_id, status, ai_screening_score, ats_metrics)
       VALUES (?, ?, ?, 'applied', ?, ?)`,
      [id, jobId, studentId, aiScore, JSON.stringify(atsMetrics)]
    );

    res.status(201).json({ success: true, message: 'Application submitted successfully', aiScore, atsMetrics });
  } catch (err) {
    next(err);
  }
};

export const getJobApplications = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const { rows } = await query(`
      SELECT ja.*, u.full_name, u.email, u.phone, u.college_name, u.resume_url
      FROM job_applications ja
      JOIN users u ON ja.student_id = u.id
      WHERE ja.job_id = ?
      ORDER BY ja.ai_screening_score DESC, ja.applied_at DESC
    `, [jobId]);

    res.json({ success: true, applications: rows });
  } catch (err) {
    next(err);
  }
};

export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }

    await query('UPDATE job_applications SET status = ? WHERE id = ?', [status, appId]);
    res.json({ success: true, message: 'Application status updated successfully' });
  } catch (err) {
    next(err);
  }
};
