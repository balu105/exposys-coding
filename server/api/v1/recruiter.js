import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce Recruiter role (or Company Admins)
router.use(authorize(['admin', 'recruiter']));

/**
 * Publish Job Posting
 * POST /api/v1/recruiter/jobs
 */
router.post('/jobs', async (req, res, next) => {
  try {
    const { title, description, requirements, skillsRequired, location, salaryPackage } = req.body;
    const tenantId = req.user.tenant_id;

    if (!title || !description) {
      throw new AppError('Title and description are required', 400);
    }

    const companyRes = await query('SELECT id FROM companies WHERE tenant_id = ?', [tenantId]);
    const companyId = companyRes.rows[0]?.id;
    if (!companyId) throw new AppError('Company profile not configured yet', 400);

    const jobId = uuidv4();
    await query(
      `INSERT INTO job_postings (id, company_id, title, description, requirements, skills_required, location, salary_package, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
      [jobId, companyId, title, description, requirements || '', JSON.stringify(skillsRequired || []), location || '', salaryPackage || '']
    );

    res.status(201).json({ success: true, message: 'Job vacancy published successfully', jobId });
  } catch (err) {
    next(err);
  }
});

/**
 * Get Candidate Pipeline
 * GET /api/v1/recruiter/jobs/:jobId/pipeline
 */
router.get('/jobs/:jobId/pipeline', async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { rows } = await query(
      `SELECT cp.id, cp.stage, cp.ai_score, u.full_name AS candidate_name, u.email, sp.resume_url
       FROM candidate_pipeline cp
       JOIN students s ON cp.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN student_profiles sp ON s.id = sp.student_id
       WHERE cp.job_id = ?
       ORDER BY cp.created_at DESC`,
      [jobId]
    );

    res.json({ success: true, pipeline: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Transition Pipeline Stage (Kanban board update)
 * PUT /api/v1/recruiter/pipeline/:id/stage
 */
router.put('/pipeline/:id/stage', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stage } = req.body;

    if (!['applied', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected'].includes(stage)) {
      throw new AppError('Invalid pipeline stage', 400);
    }

    const result = await query(
      'UPDATE candidate_pipeline SET stage = ? WHERE id = ?',
      [stage, id]
    );

    if (result.affectedRows === 0) {
      throw new AppError('Application tracking record not found', 404);
    }

    res.json({ success: true, message: 'Candidate pipeline stage updated successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
