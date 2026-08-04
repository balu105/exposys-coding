import { query } from '../../config/db.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    // Global standard Admin stats - No tenant scope
    const [candidateRes, testRes, questionRes, flagRes] = await Promise.all([
      query('SELECT COUNT(*) AS count FROM users'),
      query('SELECT COUNT(*) AS count FROM tests WHERE is_published = 1'),
      query('SELECT COUNT(*) AS count FROM questions WHERE is_active = 1'),
      query('SELECT COUNT(*) AS count FROM suspicious_activities WHERE flagged_for_review = 1'),
    ]);

    const subChartRes = await query(`
      SELECT DATE_FORMAT(s.submitted_at, '%a') AS day,
        SUM(s.status = 'accepted') AS accepted,
        SUM(s.status = 'wrong_answer') AS wrong,
        SUM(s.status IN ('runtime_error','compile_error','time_limit')) AS error
      FROM submissions s
      WHERE s.submitted_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY day ORDER BY MIN(s.submitted_at)`);

    const candidateListRes = await query(`
      SELECT u.id, u.full_name, u.email, u.college_name, u.created_at,
        COUNT(DISTINCT CASE WHEN ta.status = 'completed' THEN ta.test_id END) AS tests_taken,
        ROUND(AVG(ta.final_score),0) AS avg_score,
        MAX(sa.suspicion_score) AS max_suspicion
      FROM users u
      LEFT JOIN test_assignments ta ON ta.user_id = u.id AND ta.status = 'completed'
      LEFT JOIN suspicious_activities sa ON sa.user_id = u.id
      GROUP BY u.id, u.full_name, u.email, u.college_name, u.created_at
      ORDER BY u.created_at DESC LIMIT 100`);

    const recentFlags = await query(`
      SELECT sa.user_id, u.full_name AS user_name, sa.suspicion_score, sa.risk_level
      FROM suspicious_activities sa
      JOIN users u ON sa.user_id = u.id
      WHERE sa.flagged_for_review = 1
      ORDER BY sa.suspicion_score DESC LIMIT 5`);

    const testReports = await query(`
      SELECT t.id, t.title,
        COUNT(DISTINCT CASE WHEN ta.status = 'completed' THEN ta.user_id END) AS candidate_count,
        ROUND(AVG(ta.final_score),0) AS avg_score,
        ROUND(100.0 * SUM(ta.final_score >= t.pass_score) / NULLIF(COUNT(ta.id), 0), 0) AS pass_rate,
        SUM(sa.flagged_for_review = 1) AS flagged_count
      FROM tests t
      LEFT JOIN test_assignments ta ON ta.test_id = t.id AND ta.status = 'completed'
      LEFT JOIN suspicious_activities sa ON sa.test_id = t.id
      GROUP BY t.id, t.title, t.created_at
      ORDER BY t.created_at DESC`);

    const performanceChart = await query(`
      SELECT t.title AS name,
        COALESCE(ROUND(AVG(ta.final_score),0), 0) AS avg,
        COALESCE(ROUND(100.0 * SUM(ta.final_score >= t.pass_score) / NULLIF(COUNT(CASE WHEN ta.status = 'completed' THEN 1 END), 0), 0), 0) AS pass_rate
      FROM tests t
      LEFT JOIN test_assignments ta ON ta.test_id = t.id AND ta.status = 'completed'
      GROUP BY t.id, t.title, t.created_at
      ORDER BY t.created_at DESC
      LIMIT 8`);

    const leaderboard = await query(`
      SELECT u.id AS user_id, u.full_name, u.college_name,
        ROUND(AVG(ta.final_score), 0) AS score,
        COUNT(ta.test_id) AS tests_completed
      FROM test_assignments ta
      JOIN users u ON u.id = ta.user_id
      WHERE ta.status = 'completed' AND ta.final_score IS NOT NULL
      GROUP BY u.id, u.full_name, u.college_name
      ORDER BY score DESC, tests_completed DESC
      LIMIT 10`);

    res.json({
      success: true,
      total_candidates:  parseInt(candidateRes.rows[0].count),
      active_tests:      parseInt(testRes.rows[0].count),
      total_questions:   parseInt(questionRes.rows[0].count),
      flagged_activities:parseInt(flagRes.rows[0].count),
      submission_chart:  subChartRes.rows,
      candidates:        candidateListRes.rows,
      recent_flags:      recentFlags.rows,
      test_reports:      testReports.rows,
      performance_chart: performanceChart.rows,
      leaderboard:       leaderboard.rows,
    });
  } catch (err) { next(err); }
};

export const exportReport = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const { rows } = await query(`
      SELECT u.full_name, u.email, u.college_name,
             ta.final_score, ta.time_taken_minutes, ta.status, ta.completed_at,
             sa.suspicion_score, sa.risk_level, sa.tab_switches,
             sa.face_missing_events, sa.multiple_face_events
      FROM test_assignments ta
      JOIN users u ON ta.user_id = u.id
      LEFT JOIN suspicious_activities sa ON sa.user_id = ta.user_id AND sa.test_id = ta.test_id
      WHERE ta.test_id = $1 ORDER BY ta.final_score IS NULL ASC, ta.final_score DESC`, [testId]);

    const headers = ['Name','Email','College','Score','Time(min)','Status','Submitted','Suspicion%','Risk','TabSwitches','FaceMissing','MultiFace'];
    const csv = [
      headers.join(','),
      ...rows.map(r => [
        `"${r.full_name}"`, r.email, `"${r.college_name || ''}"`,
        r.final_score ?? '', r.time_taken_minutes ?? '', r.status,
        r.completed_at ? new Date(r.completed_at).toLocaleString() : '',
        r.suspicion_score ?? 0, r.risk_level ?? 'low',
        r.tab_switches ?? 0, r.face_missing_events ?? 0, r.multiple_face_events ?? 0,
      ].join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="report_${testId}.csv"`);
    res.send(csv);
  } catch (err) { next(err); }
};

export const getLeaderboard = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const { rows } = await query(`
      SELECT u.full_name, u.college_name, ta.final_score AS score, ta.time_taken_minutes, ta.user_id
      FROM test_assignments ta JOIN users u ON ta.user_id = u.id
      WHERE ta.test_id = $1 AND ta.final_score IS NOT NULL
      ORDER BY ta.final_score DESC, ta.time_taken_minutes ASC LIMIT 20`, [testId]);
    res.json({ success: true, leaderboard: rows });
  } catch (err) { next(err); }
};

export const getPerformance = async (req, res, next) => {
  try {
    const { testId, userId } = req.query;
    let q = `
      SELECT ta.user_id, u.full_name, ta.test_id, t.title AS test_title,
             ta.final_score, ta.status, ta.completed_at,
             ta.time_taken_minutes, t.pass_score
      FROM test_assignments ta
      JOIN users u ON ta.user_id = u.id
      JOIN tests t ON ta.test_id = t.id
      WHERE ta.status IN ('completed','terminated')`;
    const params = [];
    if (testId) { params.push(testId); q += ` AND ta.test_id = $${params.length}`; }
    if (userId) { params.push(userId); q += ` AND ta.user_id = $${params.length}`; }
    q += ` ORDER BY ta.completed_at DESC LIMIT 100`;
    const { rows } = await query(q, params);
    res.json({ success: true, performance: rows });
  } catch (err) { next(err); }
};
