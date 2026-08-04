import { Router } from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';

const router = Router();

// Enforce College Admin / Super Admin scope
router.use(authorize(['admin', 'super_admin']));

/**
 * Add Department
 * POST /api/v1/college/departments
 */
router.post('/departments', async (req, res, next) => {
  try {
    const { name, code } = req.body;
    const tenantId = req.user.tenant_id;

    if (!name) throw new AppError('Department name is required', 400);

    const id = uuidv4();
    await query(
      'INSERT INTO departments (id, tenant_id, name, code) VALUES (?, ?, ?, ?)',
      [id, tenantId, name, code || '']
    );

    res.status(201).json({ success: true, message: 'Department added successfully', id });
  } catch (err) {
    next(err);
  }
});

/**
 * Onboard Faculty
 * POST /api/v1/college/faculty
 */
router.post('/faculty', async (req, res, next) => {
  try {
    const { fullName, email, password, departmentId } = req.body;
    const tenantId = req.user.tenant_id;

    if (!fullName || !email || !password || !departmentId) {
      throw new AppError('All faculty fields are required', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = uuidv4();

    await query(
      `INSERT INTO faculty (id, tenant_id, department_id, full_name, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, tenantId, departmentId, fullName, email, passwordHash]
    );

    res.status(201).json({ success: true, message: 'Faculty onboarded successfully', id });
  } catch (err) {
    next(err);
  }
});

/**
 * List College Faculty
 * GET /api/v1/college/faculty
 */
router.get('/faculty', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      `SELECT f.id, f.full_name, f.email, f.is_active, d.name AS department_name 
       FROM faculty f
       JOIN departments d ON f.department_id = d.id
       WHERE f.tenant_id = ?`,
      [tenantId]
    );

    res.json({ success: true, faculty: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Create Academic Batch
 * POST /api/v1/college/batches
 */
router.post('/batches', async (req, res, next) => {
  try {
    const { name, academicYearId } = req.body;
    const tenantId = req.user.tenant_id;

    if (!name || !academicYearId) {
      throw new AppError('Name and academic year ID are required', 400);
    }

    const id = uuidv4();
    await query(
      'INSERT INTO batches (id, tenant_id, academic_year_id, name) VALUES (?, ?, ?, ?)',
      [id, tenantId, academicYearId, name]
    );

    res.status(201).json({ success: true, message: 'Academic batch created successfully', id });
  } catch (err) {
    next(err);
  }
});

/**
 * List Departments
 * GET /api/v1/college/departments
 */
router.get('/departments', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      'SELECT * FROM departments WHERE tenant_id = ? ORDER BY name ASC',
      [tenantId]
    );
    res.json({ success: true, departments: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * List Batches
 * GET /api/v1/college/batches
 */
router.get('/batches', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      `SELECT b.*, ay.year_name AS academic_year_name 
       FROM batches b
       JOIN academic_years ay ON b.academic_year_id = ay.id
       WHERE b.tenant_id = ? 
       ORDER BY b.created_at DESC`,
      [tenantId]
    );
    res.json({ success: true, batches: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * List Academic Years
 * GET /api/v1/college/academic-years
 */
router.get('/academic-years', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      'SELECT * FROM academic_years WHERE tenant_id = ? ORDER BY year_name DESC',
      [tenantId]
    );
    res.json({ success: true, academicYears: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Create Academic Year
 * POST /api/v1/college/academic-years
 */
router.post('/academic-years', async (req, res, next) => {
  try {
    const { yearName, status } = req.body;
    const tenantId = req.user.tenant_id;

    if (!yearName) throw new AppError('Year name is required', 400);

    const id = uuidv4();
    await query(
      'INSERT INTO academic_years (id, tenant_id, year_name, status) VALUES (?, ?, ?, ?)',
      [id, tenantId, yearName, status || 'active']
    );

    res.status(201).json({ success: true, message: 'Academic year created successfully', id });
  } catch (err) {
    next(err);
  }
});

/**
 * List Semesters
 * GET /api/v1/college/semesters
 */
router.get('/semesters', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows } = await query(
      `SELECT s.*, b.name AS batch_name 
       FROM semesters s
       JOIN batches b ON s.batch_id = b.id
       WHERE s.tenant_id = ? 
       ORDER BY s.semester_number ASC`,
      [tenantId]
    );
    res.json({ success: true, semesters: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Create Semester
 * POST /api/v1/college/semesters
 */
router.post('/semesters', async (req, res, next) => {
  try {
    const { batchId, semesterNumber, name } = req.body;
    const tenantId = req.user.tenant_id;

    if (!batchId || !semesterNumber) {
      throw new AppError('Batch ID and semester number are required', 400);
    }

    const id = uuidv4();
    await query(
      'INSERT INTO semesters (id, tenant_id, batch_id, semester_number, name) VALUES (?, ?, ?, ?, ?)',
      [id, tenantId, batchId, semesterNumber, name || `Semester ${semesterNumber}`]
    );

    res.status(201).json({ success: true, message: 'Semester created successfully', id });
  } catch (err) {
    next(err);
  }
});

export default router;
