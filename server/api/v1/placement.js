import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce Placement Officer role (in general admins with placement context, or specifically college level placement officers)
router.use(authorize(['admin', 'recruiter']));

/**
 * Create Placement Drive
 * POST /api/v1/placement/drives
 */
router.post('/drives', async (req, res, next) => {
  try {
    const { title, description, startDate, endDate, minCgpa, maxBacklogs } = req.body;
    const tenantId = req.user.tenant_id;

    if (!title) throw new AppError('Drive title is required', 400);

    const driveId = uuidv4();
    await query(
      `INSERT INTO placement_drives (id, tenant_id, title, description, start_date, end_date, status)
       VALUES (?, ?, ?, ?, ?, ?, 'upcoming')`,
      [driveId, tenantId, title, description || '', startDate, endDate]
    );

    // Save eligibility rules
    const ruleId = uuidv4();
    await query(
      `INSERT INTO eligibility_rules (id, drive_id, min_cgpa, max_backlogs)
       VALUES (?, ?, ?, ?)`,
      [ruleId, driveId, minCgpa || 0.0, maxBacklogs || 0]
    );

    res.status(201).json({ success: true, message: 'Placement drive established', driveId });
  } catch (err) {
    next(err);
  }
});

/**
 * List Placement Drives
 * GET /api/v1/placement/drives
 */
router.get('/drives', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      `SELECT pd.*, er.min_cgpa, er.max_backlogs 
       FROM placement_drives pd
       LEFT JOIN eligibility_rules er ON pd.id = er.drive_id
       WHERE pd.tenant_id = ?`,
      [tenantId]
    );

    res.json({ success: true, drives: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Track Placement Offers
 * GET /api/v1/placement/offers
 */
router.get('/offers', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      `SELECT o.id, o.salary_offered, o.joining_date, o.status, jp.title AS job_title, u.full_name AS student_name
       FROM offers o
       JOIN job_postings jp ON o.job_id = jp.id
       JOIN students s ON o.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE u.tenant_id = ?`,
      [tenantId]
    );

    res.json({ success: true, offers: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
