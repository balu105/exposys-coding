import { Router } from 'express';
import { query } from '../../config/db.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ── Middleware ────────────────────────────────────────────
// All admin endpoints require authentication and admin role

router.use(authorize(['admin', 'super_admin', 'recruiter']));

// ── Problem Management ────────────────────────────────────

/**
 * Create a new problem
 * POST /api/admin/problems
 */
router.post('/problems', async (req, res, next) => {
  try {
    const {
      title,
      slug,
      description,
      constraints,
      inputFormat,
      outputFormat,
      sampleInput,
      sampleOutput,
      explanation,
      difficulty,
      tags,
      timeLimitMs,
      memoryLimitMb,
      starterCode,
    } = req.body;

    if (!title || !slug || !description) {
      throw new AppError('Title, slug, and description are required', 400);
    }

    // Check for duplicate slug
    const existing = await query('SELECT * FROM questions WHERE slug = ?', [slug]);
    if (existing && existing.length > 0) {
      throw new AppError('Problem with this slug already exists', 409);
    }

    const problemId = uuidv4();

    await query(
      `INSERT INTO questions (id, title, slug, description, constraints, input_format, output_format, sample_input, sample_output, explanation, difficulty, tags, time_limit_ms, memory_limit_mb, starter_code, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        problemId,
        title,
        slug,
        description,
        constraints || '',
        inputFormat || '',
        outputFormat || '',
        sampleInput || '',
        sampleOutput || '',
        explanation || '',
        difficulty || 'medium',
        JSON.stringify(tags || []),
        timeLimitMs || 2000,
        memoryLimitMb || 256,
        JSON.stringify(starterCode || {}),
        req.user.id,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Problem created successfully',
      problemId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Update problem details
 * PATCH /api/admin/problems/:problemId
 */
router.patch('/problems/:problemId', async (req, res, next) => {
  try {
    const { problemId } = req.params;
    const updates = req.body;

    // Verify problem exists
    const problem = await query('SELECT * FROM questions WHERE id = ?', [problemId]);
    if (!problem || problem.length === 0) {
      throw new AppError('Problem not found', 404);
    }

    // Update problem
    const updateFields = {};
    const allowedFields = [
      'title',
      'description',
      'constraints',
      'input_format',
      'output_format',
      'sample_input',
      'sample_output',
      'explanation',
      'difficulty',
      'tags',
      'time_limit_ms',
      'memory_limit_mb',
      'starter_code',
    ];

    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        updateFields[field] = updates[field];
      }
    });

    if (Object.keys(updateFields).length > 0) {
      updateFields.updated_at = new Date();
      await query('UPDATE questions SET ? WHERE id = ?', [updateFields, problemId]);
    }

    res.json({
      success: true,
      message: 'Problem updated successfully',
    });
  } catch (err) {
    next(err);
  }
});

// ── Test Case Management ──────────────────────────────────

/**
 * Upload test cases for a problem
 * POST /api/admin/problems/:problemId/testcases
 */
router.post('/problems/:problemId/testcases', async (req, res, next) => {
  try {
    const { problemId } = req.params;
    const { testCases } = req.body;

    if (!Array.isArray(testCases) || testCases.length === 0) {
      throw new AppError('Test cases array is required and must not be empty', 400);
    }

    // Validate test cases
    for (const tc of testCases) {
      if (!tc.input || tc.expected_output === undefined) {
        throw new AppError('Each test case must have input and expected_output', 400);
      }
    }

    // Verify problem exists
    const problem = await query('SELECT * FROM questions WHERE id = ?', [problemId]);
    if (!problem || problem.length === 0) {
      throw new AppError('Problem not found', 404);
    }

    // Update hidden test cases (merge with existing)
    const existingTC = JSON.parse(problem[0].hidden_test_cases || '[]');

    // Separate visible (sample) and hidden test cases
    const sampleTC = testCases.filter((tc) => tc.visible === true);
    const hiddenTC = testCases.filter((tc) => tc.visible !== true);

    // If this is the first test case and it's being marked as sample, update sample_input/output
    if (sampleTC.length > 0) {
      const firstSample = sampleTC[0];
      await query('UPDATE questions SET sample_input = ?, sample_output = ? WHERE id = ?', [
        firstSample.input,
        firstSample.expected_output,
        problemId,
      ]);
    }

    // Store all test cases (visible and hidden) in hidden_test_cases column
    await query('UPDATE questions SET hidden_test_cases = ?, updated_at = NOW() WHERE id = ?', [
      JSON.stringify(testCases),
      problemId,
    ]);

    res.json({
      success: true,
      message: `${testCases.length} test cases uploaded successfully`,
      testCaseCount: testCases.length,
      sampleCount: sampleTC.length,
      hiddenCount: hiddenTC.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get test cases for a problem
 * GET /api/admin/problems/:problemId/testcases
 */
router.get('/problems/:problemId/testcases', async (req, res, next) => {
  try {
    const { problemId } = req.params;

    const problem = await query('SELECT hidden_test_cases FROM questions WHERE id = ?', [problemId]);
    if (!problem || problem.length === 0) {
      throw new AppError('Problem not found', 404);
    }

    const testCases = JSON.parse(problem[0].hidden_test_cases || '[]');

    res.json({
      success: true,
      testCases,
      total: testCases.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Add single test case
 * POST /api/admin/problems/:problemId/testcases/add
 */
router.post('/problems/:problemId/testcases/add', async (req, res, next) => {
  try {
    const { problemId } = req.params;
    const { input, expected_output, explanation, visible } = req.body;

    if (!input || expected_output === undefined) {
      throw new AppError('Input and expected_output are required', 400);
    }

    const problem = await query('SELECT hidden_test_cases FROM questions WHERE id = ?', [problemId]);
    if (!problem || problem.length === 0) {
      throw new AppError('Problem not found', 404);
    }

    const testCases = JSON.parse(problem[0].hidden_test_cases || '[]');

    testCases.push({
      input,
      expected_output,
      explanation: explanation || '',
      visible: visible || false,
    });

    await query('UPDATE questions SET hidden_test_cases = ?, updated_at = NOW() WHERE id = ?', [
      JSON.stringify(testCases),
      problemId,
    ]);

    res.status(201).json({
      success: true,
      message: 'Test case added successfully',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Delete test case
 * DELETE /api/admin/problems/:problemId/testcases/:index
 */
router.delete('/problems/:problemId/testcases/:index', async (req, res, next) => {
  try {
    const { problemId, index } = req.params;

    const problem = await query('SELECT hidden_test_cases FROM questions WHERE id = ?', [problemId]);
    if (!problem || problem.length === 0) {
      throw new AppError('Problem not found', 404);
    }

    let testCases = JSON.parse(problem[0].hidden_test_cases || '[]');
    const idx = parseInt(index);

    if (idx < 0 || idx >= testCases.length) {
      throw new AppError('Invalid test case index', 400);
    }

    testCases = testCases.filter((_, i) => i !== idx);

    await query('UPDATE questions SET hidden_test_cases = ?, updated_at = NOW() WHERE id = ?', [
      JSON.stringify(testCases),
      problemId,
    ]);

    res.json({
      success: true,
      message: 'Test case deleted successfully',
    });
  } catch (err) {
    next(err);
  }
});

// ── Submission Management & Analytics ─────────────────────

/**
 * Get submissions for a problem/test
 * GET /api/admin/submissions?testId=xx&problemId=yy
 */
router.get('/submissions', async (req, res, next) => {
  try {
    const { testId, problemId, status, limit = 50, offset = 0 } = req.query;

    let whereClause = '1=1';
    const params = [];

    if (testId) {
      whereClause += ' AND test_id = ?';
      params.push(testId);
    }

    if (problemId) {
      whereClause += ' AND question_id = ?';
      params.push(problemId);
    }

    if (status) {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    params.push(parseInt(limit), parseInt(offset));

    const submissions = await query(
      `SELECT s.*, u.full_name, u.email, q.title as question_title
       FROM submissions s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN questions q ON s.question_id = q.id
       WHERE ${whereClause}
       ORDER BY s.submitted_at DESC
       LIMIT ? OFFSET ?`,
      params
    );

    res.json({
      success: true,
      submissions,
      total: submissions.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get submission details with execution results
 * GET /api/admin/submissions/:submissionId
 */
router.get('/submissions/:submissionId', async (req, res, next) => {
  try {
    const { submissionId } = req.params;

    const submission = await query('SELECT * FROM submissions WHERE id = ?', [submissionId]);
    if (!submission || submission.length === 0) {
      throw new AppError('Submission not found', 404);
    }

    const results = await query('SELECT * FROM execution_results WHERE submission_id = ? ORDER BY test_case_index', [
      submissionId,
    ]);

    res.json({
      success: true,
      submission: submission[0],
      executionResults: results,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get problem statistics
 * GET /api/admin/problems/:problemId/stats
 */
router.get('/problems/:problemId/stats', async (req, res, next) => {
  try {
    const { problemId } = req.params;

    const stats = await query(
      `SELECT 
         COUNT(DISTINCT s.user_id) as total_submissions,
         COUNT(DISTINCT CASE WHEN s.status = 'accepted' THEN s.user_id END) as solved_by,
         COUNT(CASE WHEN s.status = 'accepted' THEN 1 END) as accepted_submissions,
         COUNT(CASE WHEN s.status = 'wrong_answer' THEN 1 END) as wrong_answer_count,
         COUNT(CASE WHEN s.status = 'runtime_error' THEN 1 END) as runtime_error_count,
         COUNT(CASE WHEN s.status = 'time_limit' THEN 1 END) as timeout_count,
         AVG(CASE WHEN s.status = 'accepted' THEN s.execution_time_ms END) as avg_execution_time,
         MAX(CASE WHEN s.status = 'accepted' THEN s.execution_time_ms END) as max_execution_time
       FROM submissions s
       WHERE s.question_id = ?`,
      [problemId]
    );

    res.json({
      success: true,
      stats: stats[0],
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get problem list
 * GET /api/admin/problems
 */
router.get('/problems', async (req, res, next) => {
  try {
    const { difficulty, limit = 20, offset = 0, search } = req.query;

    let whereClause = '1=1';
    const params = [];

    if (difficulty) {
      whereClause += ' AND difficulty = ?';
      params.push(difficulty);
    }

    if (search) {
      whereClause += ' AND (title LIKE ? OR description LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    params.push(parseInt(limit), parseInt(offset));

    const problems = await query(
      `SELECT id, title, slug, difficulty, time_limit_ms, memory_limit_mb, created_at,
              (SELECT COUNT(*) FROM submissions s WHERE s.question_id = questions.id AND s.status = 'accepted') as solved_count,
              (SELECT COUNT(*) FROM submissions s WHERE s.question_id = questions.id) as submission_count
       FROM questions
       WHERE ${whereClause}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      params
    );

    res.json({
      success: true,
      problems,
    });
  } catch (err) {
    next(err);
  }
});

// ── Tenant Management (Super Admin Only) ──────────────────

/**
 * Get all tenants
 * GET /api/admin/tenants
 */
router.get('/tenants', async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      throw new AppError('Super Admin access required', 403);
    }
    const { rows } = await query('SELECT * FROM tenants ORDER BY created_at DESC');
    res.json({ success: true, tenants: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * Create a new tenant
 * POST /api/admin/tenants
 */
router.post('/tenants', async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      throw new AppError('Super Admin access required', 403);
    }
    const { name, type, status, settings } = req.body;
    if (!name || !type) {
      throw new AppError('Name and type are required', 400);
    }

    const id = uuidv4();
    await query(
      'INSERT INTO tenants (id, name, type, status, settings) VALUES (?, ?, ?, ?, ?)',
      [id, name, type, status || 'trial', JSON.stringify(settings || {})]
    );

    res.status(201).json({
      success: true,
      message: 'Tenant onboarded successfully',
      tenantId: id,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Delete a tenant
 * DELETE /api/admin/tenants/:id
 */
router.delete('/tenants/:id', async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      throw new AppError('Super Admin access required', 403);
    }
    const { id } = req.params;
    await query('DELETE FROM tenants WHERE id = ?', [id]);
    res.json({ success: true, message: 'Tenant deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
