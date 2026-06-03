import { query } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';

const parseJSONField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

// ── Candidate dashboard ────────────────────────────────────
export const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [totalRes, pendingRes, completedRes, avgRes, upcomingRes, recentRes, notifRes] = await Promise.all([
      query('SELECT COUNT(*) AS count FROM test_assignments WHERE user_id = ?', [userId]),
      query("SELECT COUNT(*) AS count FROM test_assignments WHERE user_id = ? AND status = 'pending'", [userId]),
      query("SELECT COUNT(*) AS count FROM test_assignments WHERE user_id = ? AND status = 'completed'", [userId]),
      query('SELECT ROUND(AVG(final_score)) AS avg FROM test_assignments WHERE user_id = ? AND final_score IS NOT NULL', [userId]),
      query(`
        SELECT ta.*, t.title, t.duration_minutes, t.start_time, t.allowed_languages
        FROM test_assignments ta JOIN tests t ON ta.test_id = t.id
        WHERE ta.user_id = ? AND ta.status IN ('pending','in_progress') AND t.is_published = 1
        ORDER BY t.start_time ASC LIMIT 5`, [userId]),
      query(`
        SELECT ta.id, t.title AS title, ta.final_score, ta.completed_at, t.pass_score
        FROM test_assignments ta JOIN tests t ON ta.test_id = t.id
        WHERE ta.user_id = ? AND ta.status = 'completed'
        ORDER BY ta.completed_at DESC LIMIT 5`, [userId]),
      query('SELECT * FROM notifications WHERE user_id = ? AND is_read = 0 ORDER BY created_at DESC LIMIT 10', [userId]),
    ]);

    res.json({
      success: true,
      total_tests:     parseInt(totalRes.rows[0].count),
      pending_tests:   parseInt(pendingRes.rows[0].count),
      completed_tests: parseInt(completedRes.rows[0].count),
      avg_score:       avgRes.rows[0].avg,
      upcoming_tests:  upcomingRes.rows,
      recent_results:  recentRes.rows,
      notifications:   notifRes.rows,
    });
  } catch (err) { next(err); }
};

// ── Get my tests ───────────────────────────────────────────
export const getMyTests = async (req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT ta.id, ta.status, ta.started_at, ta.completed_at, ta.final_score,
             t.id AS test_id, t.title, t.duration_minutes, t.start_time, t.end_time,
             t.allowed_languages, t.proctoring_enabled,
             (SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) AS question_count
      FROM test_assignments ta JOIN tests t ON ta.test_id = t.id
      WHERE ta.user_id = ? AND t.is_published = 1
      ORDER BY ta.assigned_at DESC`, [req.user.id]);

    res.json({ success: true, tests: rows.map(r => ({ ...r, id: r.test_id })) });
  } catch (err) { next(err); }
};

// ── Get test details (for IDE) ─────────────────────────────
export const getTestDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const asgn = await query(
      'SELECT * FROM test_assignments WHERE test_id = ? AND user_id = ?',
      [id, userId]
    );
    if (!asgn.rows[0]) throw new AppError('Test not assigned to you', 403);
    if (asgn.rows[0].status === 'terminated') throw new AppError('Your test access has been terminated', 403);

    const testRes = await query('SELECT * FROM tests WHERE id = ? AND is_published = 1', [id]);
    if (!testRes.rows[0]) throw new AppError('Test not found', 404);

    const questionsRes = await query(`
      SELECT q.id, q.title, q.description, q.constraints, q.input_format, q.output_format,
             q.sample_input, q.sample_output, q.explanation, q.difficulty, q.tags,
             q.time_limit_ms, q.memory_limit_mb, q.starter_code, tq.question_order, tq.marks
      FROM test_questions tq JOIN questions q ON tq.question_id = q.id
      WHERE tq.test_id = ? ORDER BY tq.question_order ASC`, [id]);

    const questions = questionsRes.rows.map((q) => ({
      ...q,
      starter_code: parseJSONField(q.starter_code) || {},
    }));

    if (asgn.rows[0].status === 'pending') {
      await query(
        "UPDATE test_assignments SET status = 'in_progress', started_at = NOW() WHERE test_id = ? AND user_id = ?",
        [id, userId]
      );
    }

    res.json({ success: true, test: testRes.rows[0], questions });
  } catch (err) { next(err); }
};

// ── Get results ────────────────────────────────────────────
export const getResults = async (req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT ta.final_score, ta.completed_at, ta.time_taken_minutes, ta.status,
             t.title AS test_title, t.pass_score, t.id AS test_id,
             (SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) AS question_count,
             (SELECT COUNT(*) FROM submissions s WHERE s.test_id = t.id AND s.user_id = ta.user_id AND s.is_final = 1) AS submitted_questions
      FROM test_assignments ta JOIN tests t ON ta.test_id = t.id
      WHERE ta.user_id = ? AND ta.status IN ('completed','terminated')
      ORDER BY ta.completed_at DESC`, [req.user.id]);

    res.json({ success: true, results: rows });
  } catch (err) { next(err); }
};

// ── Get result for one completed test ───────────────────────
export const getResultByTest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [summaryRows, submissionRows] = await Promise.all([
      query(`
        SELECT ta.final_score, ta.completed_at, ta.time_taken_minutes, ta.status,
               t.title AS test_title, t.pass_score, t.id AS test_id,
               (SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) AS question_count
        FROM test_assignments ta JOIN tests t ON ta.test_id = t.id
        WHERE ta.user_id = ? AND ta.test_id = ? AND ta.status IN ('completed','terminated')
        LIMIT 1`, [req.user.id, id]),
      query(`
        SELECT s.id AS submission_id, s.question_id, s.status, s.score, s.test_cases_passed, s.total_test_cases,
               q.title AS question_title, q.marks AS max_score
        FROM submissions s
        JOIN questions q ON s.question_id = q.id
        WHERE s.test_id = ? AND s.user_id = ? AND s.is_final = 1
        ORDER BY q.title ASC`, [id, req.user.id]),
    ]);

    if (!summaryRows.rows[0]) {
      throw new AppError('Result not found', 404);
    }

    const submissionIds = submissionRows.rows.map((row) => row.submission_id);
    let results = [];
    if (submissionIds.length > 0) {
      const { rows: execRows } = await query(
        `SELECT submission_id, test_case_index, expected_output, actual_output, passed, time_ms, memory_kb, error_message, is_hidden
         FROM execution_results
         WHERE submission_id IN (${submissionIds.map(() => '?').join(',')})
         ORDER BY submission_id, test_case_index`, submissionIds
      );

      const execBySubmission = execRows.reduce((acc, row) => {
        if (!acc[row.submission_id]) acc[row.submission_id] = [];
        acc[row.submission_id].push({
          test_case_index: row.test_case_index,
          expected_output: row.expected_output,
          actual_output: row.actual_output,
          passed: Boolean(row.passed),
          execution_time: row.time_ms,
          memory_kb: row.memory_kb,
          error_message: row.error_message,
          is_hidden: Boolean(row.is_hidden),
          label: row.is_hidden ? 'Hidden Test Case' : `Test Case ${row.test_case_index + 1}`,
        });
        return acc;
      }, {});

      results = submissionRows.rows.map((submission) => ({
        question_id: submission.question_id,
        label: submission.question_title,
        status: submission.status,
        score: submission.score,
        max_score: submission.max_score,
        passed: submission.test_cases_passed,
        total: submission.total_test_cases,
        results: execBySubmission[submission.submission_id] || [],
      }));
    }

    const passedTotal = results.reduce((acc, item) => acc + Number(item.passed || 0), 0);
    const totalCases = results.reduce((acc, item) => acc + Number(item.total || 0), 0);

    res.json({
      success: true,
      result: {
        ...summaryRows.rows[0],
        results,
        passed: passedTotal,
        total: totalCases,
      },
    });
  } catch (err) { next(err); }
};

// ── Get notifications ──────────────────────────────────────
export const getNotifications = async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ success: true, notifications: rows });
  } catch (err) { next(err); }
};

// ── Mark notification read ─────────────────────────────────
export const markNotificationRead = async (req, res, next) => {
  try {
    await query(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ success: true });
  } catch (err) { next(err); }
};
