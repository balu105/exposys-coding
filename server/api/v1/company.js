import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce Company Admin role
router.use(authorize(['admin', 'recruiter']));

/**
 * Configure Company Profile
 * PUT /api/v1/company/profile
 */
router.put('/profile', async (req, res, next) => {
  try {
    const { name, industry, website } = req.body;
    const tenantId = req.user.tenant_id;

    if (!name) throw new AppError('Company name is required', 400);

    // Upsert profile matching current tenant context
    const checkCompany = await query('SELECT id FROM companies WHERE tenant_id = ?', [tenantId]);

    if (checkCompany.rows[0]) {
      await query(
        'UPDATE companies SET name = ?, industry = ?, website = ? WHERE tenant_id = ?',
        [name, industry || '', website || '', tenantId]
      );
      res.json({ success: true, message: 'Company profile updated successfully' });
    } else {
      const companyId = uuidv4();
      await query(
        'INSERT INTO companies (id, tenant_id, name, industry, website) VALUES (?, ?, ?, ?, ?)',
        [companyId, tenantId, name, industry || '', website || '']
      );
      res.status(201).json({ success: true, message: 'Company profile initialized', id: companyId });
    }
  } catch (err) {
    next(err);
  }
});

/**
 * Register Panel Interviewer
 * POST /api/v1/company/interviewers
 */
router.post('/interviewers', async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body;
    const tenantId = req.user.tenant_id;

    if (!fullName || !email || !password) {
      throw new AppError('Full name, email, and password are required', 400);
    }

    const companyRes = await query('SELECT id FROM companies WHERE tenant_id = ?', [tenantId]);
    const companyId = companyRes.rows[0]?.id;
    if (!companyId) throw new AppError('Company profile not configured yet', 400);

    const id = uuidv4();
    await query(
      `INSERT INTO interviewers (id, company_id, full_name, email, password_hash)
       VALUES (?, ?, ?, ?, ?)`,
      [id, companyId, fullName, email, password] // Raw password or hash based on team scope
    );

    res.status(201).json({ success: true, message: 'Panel interviewer registered', id });
  } catch (err) {
    next(err);
  }
});

/**
 * Get Company Profile
 * GET /api/v1/company/profile
 */
router.get('/profile', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query('SELECT * FROM companies WHERE tenant_id = ?', [tenantId]);
    res.json({ success: true, profile: rows[0] || null });
  } catch (err) {
    next(err);
  }
});

/**
 * List Panel Interviewers
 * GET /api/v1/company/interviewers
 */
router.get('/interviewers', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const companyRes = await query('SELECT id FROM companies WHERE tenant_id = ?', [tenantId]);
    const companyId = companyRes.rows[0]?.id;
    if (!companyId) return res.json({ success: true, interviewers: [] });

    const { rows } = await query('SELECT id, full_name, email, created_at FROM interviewers WHERE company_id = ?', [companyId]);
    res.json({ success: true, interviewers: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
