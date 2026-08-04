import { Router } from 'express';
import { query } from '../../config/db.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';
import { getLeaderboard, refreshContestLeaderboard, streamLeaderboardUpdate } from '../../modules/analytics/leaderboardService.js';

const router = Router();

// ── Contest Management (Admin) ────────────────────────────

/**
 * Create a new contest
 * POST /api/contests
 */
router.post('/', authenticate, authorize('admin', 'recruiter'), async (req, res, next) => {
  try {
    const { title, description, type, format, startTime, endTime, maxParticipants, rules, scoringType } = req.body;

    if (!title || !startTime || !endTime) {
      throw new AppError('Title, start time, and end time are required', 400);
    }

    if (new Date(startTime) >= new Date(endTime)) {
      throw new AppError('Start time must be before end time', 400);
    }

    const contestId = uuidv4();
    const durationMinutes = Math.floor((new Date(endTime) - new Date(startTime)) / (1000 * 60));

    await query(
      `INSERT INTO contests (id, title, description, type, format, start_time, end_time, duration_minutes, max_participants, rules_text, scoring_type, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        contestId,
        title,
        description || '',
        type || 'programming',
        format || 'icpc',
        startTime,
        endTime,
        durationMinutes,
        maxParticipants || 1000,
        rules || '',
        scoringType || 'standard',
        req.user.id,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Contest created successfully',
      contestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Add problem to contest
 * POST /api/contests/:contestId/problems
 */
router.post('/:contestId/problems', authenticate, authorize('admin', 'recruiter'), async (req, res, next) => {
  try {
    const { contestId } = req.params;
    const { questionId, problemCode, points, timeLimitSec, memoryLimitMb, problemOrder } = req.body;

    if (!questionId || !problemCode) {
      throw new AppError('Question ID and problem code are required', 400);
    }

    // Verify contest exists
    const contest = await query('SELECT * FROM contests WHERE id = ?', [contestId]);
    if (!contest || contest.length === 0) {
      throw new AppError('Contest not found', 404);
    }

    const contestProblemId = uuidv4();

    await query(
      `INSERT INTO contest_problems (id, contest_id, question_id, problem_code, problem_order, points, time_limit_sec, memory_limit_mb)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        contestProblemId,
        contestId,
        questionId,
        problemCode,
        problemOrder || 1,
        points || 100,
        timeLimitSec || 2,
        memoryLimitMb || 256,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Problem added to contest',
      contestProblemId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Publish contest
 * PATCH /api/contests/:contestId/publish
 */
router.patch('/:contestId/publish', authenticate, authorize('admin', 'recruiter'), async (req, res, next) => {
  try {
    const { contestId } = req.params;

    // Verify contest exists and has problems
    const contest = await query('SELECT * FROM contests WHERE id = ?', [contestId]);
    if (!contest || contest.length === 0) {
      throw new AppError('Contest not found', 404);
    }

    const problems = await query('SELECT * FROM contest_problems WHERE contest_id = ?', [contestId]);
    if (!problems || problems.length === 0) {
      throw new AppError('Contest must have at least one problem', 400);
    }

    await query('UPDATE contests SET is_published = 1, status = ? WHERE id = ?', ['scheduled', contestId]);

    res.json({
      success: true,
      message: 'Contest published successfully',
    });
  } catch (err) {
    next(err);
  }
});

// ── Contest Registration ─────────────────────────────────

/**
 * Register user for contest
 * POST /api/contests/:contestId/register
 */
router.post('/:contestId/register', authenticate, async (req, res, next) => {
  try {
    const { contestId } = req.params;
    const userId = req.user.id;

    // Verify contest exists
    const contest = await query('SELECT * FROM contests WHERE id = ? AND is_published = 1', [contestId]);
    if (!contest || contest.length === 0) {
      throw new AppError('Contest not found or not published', 404);
    }

    const c = contest[0];

    // Check registration deadline
    if (c.registration_deadline && new Date() > new Date(c.registration_deadline)) {
      throw new AppError('Registration deadline has passed', 400);
    }

    // Check max participants
    if (c.current_participants >= c.max_participants) {
      throw new AppError('Contest is full', 400);
    }

    // Check if already registered
    const existing = await query('SELECT * FROM contest_registrations WHERE contest_id = ? AND user_id = ?', [
      contestId,
      userId,
    ]);

    if (existing && existing.length > 0) {
      throw new AppError('Already registered for this contest', 400);
    }

    const registrationId = uuidv4();

    await query(
      `INSERT INTO contest_registrations (id, contest_id, user_id, status) VALUES (?, ?, ?, ?)`,
      [registrationId, contestId, userId, 'registered']
    );

    // Increment participant count
    await query('UPDATE contests SET current_participants = current_participants + 1 WHERE id = ?', [contestId]);

    res.status(201).json({
      success: true,
      message: 'Registered for contest successfully',
      registrationId,
    });
  } catch (err) {
    next(err);
  }
});

// ── Contest Submissions ──────────────────────────────────

/**
 * Submit solution to contest
 * POST /api/contests/:contestId/submit
 */
router.post('/:contestId/submit', authenticate, async (req, res, next) => {
  try {
    const { contestId } = req.params;
    const { problemId, language, code } = req.body;
    const userId = req.user.id;

    if (!problemId || !language || !code) {
      throw new AppError('Problem ID, language, and code are required', 400);
    }

    // Verify user is registered
    const registration = await query(
      'SELECT * FROM contest_registrations WHERE contest_id = ? AND user_id = ?',
      [contestId, userId]
    );

    if (!registration || registration.length === 0) {
      throw new AppError('Not registered for this contest', 403);
    }

    // Verify contest is ongoing
    const contest = await query('SELECT * FROM contests WHERE id = ?', [contestId]);
    if (!contest || contest.length === 0) {
      throw new AppError('Contest not found', 404);
    }

    const c = contest[0];
    const now = new Date();

    if (now < new Date(c.start_time)) {
      throw new AppError('Contest has not started yet', 400);
    }

    if (now > new Date(c.end_time)) {
      throw new AppError('Contest has ended', 400);
    }

    const submissionId = uuidv4();

    // Save submission
    await query(
      `INSERT INTO contest_submissions (id, contest_id, user_id, problem_id, language, source_code, verdict)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [submissionId, contestId, userId, problemId, language, code, 'pending']
    );

    // Queue execution
    req.io.emit('submission-queued', {
      submissionId,
      contestId,
      userId,
      problemId,
    });

    res.status(201).json({
      success: true,
      message: 'Submission received',
      submissionId,
    });
  } catch (err) {
    next(err);
  }
});

// ── Leaderboard ──────────────────────────────────────────

/**
 * Get contest leaderboard
 * GET /api/contests/:contestId/leaderboard
 */
router.get('/:contestId/leaderboard', authenticate, async (req, res, next) => {
  try {
    const { contestId } = req.params;
    const { limit = 100, offset = 0 } = req.query;

    const leaderboard = await getLeaderboard(contestId, parseInt(limit), parseInt(offset));

    res.json({
      success: true,
      leaderboard,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get problem standings
 * GET /api/contests/:contestId/standings
 */
router.get('/:contestId/standings', authenticate, async (req, res, next) => {
  try {
    const { contestId } = req.params;

    const standings = await query(
      `SELECT 
         cp.problem_code,
         cp.points,
         COUNT(DISTINCT CASE WHEN cs.verdict = 'accepted' THEN cs.user_id END) as solved_by,
         MIN(CASE WHEN cs.verdict = 'accepted' THEN TIMESTAMPDIFF(MINUTE, c.start_time, cs.submitted_at) END) as first_solve_time,
         COUNT(DISTINCT cs.id) as total_submissions
       FROM contest_problems cp
       JOIN contests c ON cp.contest_id = c.id
       LEFT JOIN contest_submissions cs ON cp.question_id = cs.problem_id
       WHERE cp.contest_id = ?
       GROUP BY cp.question_id
       ORDER BY cp.problem_order`,
      [contestId]
    );

    res.json({
      success: true,
      standings,
    });
  } catch (err) {
    next(err);
  }
});

// ── Contest Details ──────────────────────────────────────

/**
 * Get contest details
 * GET /api/contests/:contestId
 */
router.get('/:contestId', authenticate, async (req, res, next) => {
  try {
    const { contestId } = req.params;

    const contest = await query(
      `SELECT c.*, COUNT(DISTINCT cr.user_id) as participants, COUNT(DISTINCT cp.id) as problem_count
       FROM contests c
       LEFT JOIN contest_registrations cr ON c.id = cr.contest_id
       LEFT JOIN contest_problems cp ON c.id = cp.contest_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [contestId]
    );

    if (!contest || contest.length === 0) {
      throw new AppError('Contest not found', 404);
    }

    const problems = await query(
      'SELECT id, problem_code, points, time_limit_sec, memory_limit_mb, problem_order FROM contest_problems WHERE contest_id = ? ORDER BY problem_order',
      [contestId]
    );

    res.json({
      success: true,
      contest: contest[0],
      problems,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Get list of contests
 * GET /api/contests
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status = 'all', limit = 20, offset = 0 } = req.query;

    let statusFilter = '';
    if (status !== 'all') {
      statusFilter = `AND c.status = '${status}'`;
    }

    const contests = await query(
      `SELECT c.*, COUNT(DISTINCT cr.user_id) as participants
       FROM contests c
       LEFT JOIN contest_registrations cr ON c.id = cr.contest_id
       WHERE c.is_published = 1 ${statusFilter}
       GROUP BY c.id
       ORDER BY c.start_time DESC
       LIMIT ? OFFSET ?`,
      [parseInt(limit), parseInt(offset)]
    );

    const total = await query(
      `SELECT COUNT(*) as count FROM contests WHERE is_published = 1 ${statusFilter}`
    );

    res.json({
      success: true,
      contests,
      total: total[0].count,
      page: Math.floor(parseInt(offset) / parseInt(limit)) + 1,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
