import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce Super Admin role
router.use(authorize(['super_admin']));

/**
 * Provision new tenant (college/company)
 * POST /api/v1/super-admin/tenants
 */
router.post('/tenants', async (req, res, next) => {
  try {
    const { name, type, status, settings } = req.body;
    if (!name || !type) {
      throw new AppError('Name and type are required', 400);
    }

    const tenantId = uuidv4();
    await query(
      `INSERT INTO tenants (id, name, type, status, settings)
       VALUES (?, ?, ?, ?, ?)`,
      [tenantId, name, type, status || 'trial', JSON.stringify(settings || {})]
    );

    res.status(201).json({
      success: true,
      message: 'Tenant provisioned successfully',
      tenantId
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get all platform tenants
 * GET /api/v1/super-admin/tenants
 */
router.get('/tenants', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM tenants ORDER BY created_at DESC');
    res.json({ success: true, tenants: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Suspend or update tenant status
 * PATCH /api/v1/super-admin/tenants/:id/status
 */
router.patch('/tenants/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'suspended', 'trial'].includes(status)) {
      throw new AppError('Invalid status value', 400);
    }

    const result = await query('UPDATE tenants SET status = ? WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) {
      throw new AppError('Tenant not found', 404);
    }

    res.json({ success: true, message: 'Tenant status updated successfully' });
  } catch (err) {
    next(err);
  }
});

/**
 * Get platform metrics & audits
 * GET /api/v1/super-admin/analytics/overview
 */
router.get('/analytics/overview', async (req, res, next) => {
  try {
    const [colleges] = await query("SELECT COUNT(*) AS count FROM tenants WHERE type = 'college'");
    const [companies] = await query("SELECT COUNT(*) AS count FROM tenants WHERE type = 'company'");
    const [users] = await query("SELECT COUNT(*) AS count FROM users");

    res.json({
      success: true,
      metrics: {
        activeColleges: colleges[0].count,
        activeCompanies: companies[0].count,
        totalRegisteredUsers: users[0].count,
        systemStatus: 'healthy',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
});

export default router;
