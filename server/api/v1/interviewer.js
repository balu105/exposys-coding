import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce Interviewer access
router.use(authorize(['admin', 'recruiter']));

/**
 * List Assigned Interviews
 * GET /api/v1/interviewer/schedule
 */
router.get('/schedule', async (req, res, next) => {
  try {
    const companyId = req.user.tenant_id; // Bound by corporate tenant context
    const interviewerId = req.user.id;

    const { rows } = await query(
      `SELECT cp.id AS pipeline_id, cp.stage, u.full_name AS student_name, jp.title AS job_title
       FROM candidate_pipeline cp
       JOIN job_postings jp ON cp.job_id = jp.id
       JOIN students s ON cp.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE cp.stage = 'interview' AND jp.company_id = (SELECT id FROM companies WHERE tenant_id = ? LIMIT 1)`,
      [companyId]
    );

    res.json({ success: true, schedule: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Submit Technical Feedback
 * POST /api/v1/interviewer/evaluations
 */
router.post('/evaluations', async (req, res, next) => {
  try {
    const { pipelineId, technicalRating, notes } = req.body;
    if (!pipelineId || !technicalRating) {
      throw new AppError('Pipeline ID and rating are required', 400);
    }

    await query(
      `UPDATE candidate_pipeline 
       SET feedback = ?
       WHERE id = ?`,
      [notes || `Technical Rating: ${technicalRating}/5`, pipelineId]
    );

    res.json({ success: true, message: 'Interviewer evaluation feedback submitted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
