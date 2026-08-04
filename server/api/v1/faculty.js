import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce Faculty role (in general admins or custom faculty logins)
router.use(authorize(['admin', 'super_admin']));

/**
 * Add Question to Pool
 * POST /api/v1/faculty/questions
 */
router.post('/questions', async (req, res, next) => {
  try {
    const { title, slug, description, difficulty, tags, timeLimitMs, memoryLimitMb } = req.body;
    const authorId = req.user.id;

    if (!title || !slug || !description) {
      throw new AppError('Title, slug, and description are required', 400);
    }

    const id = uuidv4();
    await query(
      `INSERT INTO questions (id, title, slug, description, difficulty, tags, time_limit_ms, memory_limit_mb, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, slug, description, difficulty || 'medium', JSON.stringify(tags || []), timeLimitMs || 2000, memoryLimitMb || 256, authorId]
    );

    res.status(201).json({ success: true, message: 'Question authored successfully', id });
  } catch (err) {
    next(err);
  }
});

/**
 * Launch Exam Assessment
 * POST /api/v1/faculty/assessments
 */
router.post('/assessments', async (req, res, next) => {
  try {
    const { title, description, durationMinutes, passScore } = req.body;
    const authorId = req.user.id;

    if (!title) throw new AppError('Title is required', 400);

    const testId = uuidv4();
    await query(
      `INSERT INTO tests (id, title, description, duration_minutes, pass_score, is_published, created_by)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [testId, title, description || '', durationMinutes || 60, passScore || 40, authorId]
    );

    res.status(201).json({ success: true, message: 'Assessment launched successfully', testId });
  } catch (err) {
    next(err);
  }
});

/**
 * Track Student Performance
 * GET /api/v1/faculty/performance
 */
router.get('/performance', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      `SELECT ps.*, u.full_name, u.email
       FROM placement_scores ps
       JOIN students s ON ps.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE u.tenant_id = ?
       ORDER BY ps.overall_score DESC`,
      [tenantId]
    );

    res.json({ success: true, rankings: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
