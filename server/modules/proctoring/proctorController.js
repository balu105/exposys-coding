import { query } from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';

// ── Log a proctoring event ─────────────────────────────────
export const logEvent = async (req, res, next) => {
  try {
    const { type, testId, userId, details, severity } = req.body;
    const uid = userId || req.user?.id;
    if (!type || !uid) throw new AppError('Event type and userId required');

    await query(
      `INSERT INTO proctor_logs (user_id, test_id, event_type, severity, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [uid, testId || null, type, severity || 'medium', JSON.stringify(details || {})]
    );

    // Update aggregated suspicious_activities
    const colMap = {
      tab_switch:     'tab_switches',
      fullscreen_exit:'fullscreen_exits',
      copy_attempt:   'copy_attempts',
      paste_attempt:  'copy_attempts',
      face_missing:   'face_missing_events',
      multiple_faces: 'multiple_face_events',
      noise_spike:    'noise_spike_events',
      devtools_open:  'devtools_opens',
      phone_detected: 'phone_detected_events',
    };

    // Score increments
    const scoreMap = {
      tab_switch: 8, fullscreen_exit: 7, copy_attempt: 3, paste_attempt: 3,
      face_missing: 10, multiple_faces: 15, noise_spike: 5, devtools_open: 12,
    };

    const col   = colMap[type];
    const score = scoreMap[type] || 0;

    if (col && testId) {
      await query(
        `INSERT INTO suspicious_activities (user_id, test_id, suspicion_score, ${col})
         VALUES ($1, $2, $3, 1)
         ON DUPLICATE KEY UPDATE
         ${col} = ${col} + 1,
         suspicion_score = LEAST(100, suspicion_score + $3),
         risk_level = CASE
           WHEN suspicion_score + $3 >= 75 THEN 'critical'
           WHEN suspicion_score + $3 >= 50 THEN 'high'
           WHEN suspicion_score + $3 >= 25 THEN 'medium'
           ELSE 'low' END,
         flagged_for_review = (suspicion_score + $3) >= 75,
         updated_at = NOW()`,
        [uid, testId, score]
      );
    }

    // Emit to admin monitoring room via Socket.io
    if (req.io && testId) {
      req.io.to(`monitor:${testId}`).emit('proctor:update', {
        userId: uid, testId, event: type, details, timestamp: new Date().toISOString(),
      });
    }

    res.json({ success: true });
  } catch (err) { next(err); }
};

// ── Get suspicion score ────────────────────────────────────
export const getScore = async (req, res, next) => {
  try {
    const { userId, testId } = req.params;
    const { rows } = await query(
      'SELECT * FROM suspicious_activities WHERE user_id = $1 AND test_id = $2',
      [userId, testId]
    );
    res.json({ success: true, activity: rows[0] || null });
  } catch (err) { next(err); }
};

// ── Get all suspicious activities (admin) ─────────────────
export const getActivities = async (req, res, next) => {
  try {
    const { testId } = req.query;
    const params = [];
    let q = `
      SELECT ta.user_id, ta.test_id, ta.status,
             u.full_name, u.email, u.college_name,
             COALESCE(sa.suspicion_score, 0) AS suspicion_score,
             COALESCE(sa.risk_level, 'low') AS risk_level,
             COALESCE(sa.flagged_for_review, FALSE) AS flagged_for_review,
             COALESCE(sa.tab_switches, 0) AS tab_switches,
             COALESCE(sa.face_missing_events, 0) AS face_issues,
             COALESCE(sa.noise_spike_events, 0) AS noise_events,
             (SELECT COUNT(*) FROM proctor_logs pl WHERE pl.user_id = ta.user_id AND pl.test_id = ta.test_id) AS event_count,
             ta.status = 'in_progress' AS is_active
      FROM test_assignments ta
      JOIN users u ON ta.user_id = u.id
      LEFT JOIN suspicious_activities sa ON sa.user_id = ta.user_id AND sa.test_id = ta.test_id`;

    q += ` WHERE ta.status = 'in_progress'`;
    if (testId && testId !== 'live') {
      q += ` AND ta.test_id = $1`;
      params.push(testId);
    }

    q += ` ORDER BY sa.suspicion_score DESC, ta.user_id ASC`;
    const { rows } = await query(q, params);

    const eventsRes = await query(
      `SELECT pl.*, u.full_name AS user_name
       FROM proctor_logs pl
       JOIN users u ON pl.user_id = u.id
       ${testId && testId !== 'live' ? 'WHERE pl.test_id = $1' : ''}
       ORDER BY pl.timestamp DESC LIMIT 50`,
      testId && testId !== 'live' ? [testId] : []
    );

    res.json({ success: true, activities: rows, recent_events: eventsRes.rows });
  } catch (err) { next(err); }
};

// ── Terminate candidate test ───────────────────────────────
export const terminateTest = async (req, res, next) => {
  try {
    const { userId, testId } = req.body;
    await query(
      "UPDATE test_assignments SET status = 'terminated', completed_at = NOW() WHERE user_id = $1 AND test_id = $2",
      [userId, testId]
    );
    await query(
      `INSERT INTO proctor_logs (user_id, test_id, event_type, severity, details)
       VALUES ($1,$2,'test_terminate','critical','{"terminated_by":"admin"}')`,
      [userId, testId]
    );
    if (req.io) {
      req.io.to(`candidate:${userId}`).emit('test:terminated', { message: 'Your test has been terminated by admin.' });
    }
    res.json({ success: true, message: 'Test terminated' });
  } catch (err) { next(err); }
};
