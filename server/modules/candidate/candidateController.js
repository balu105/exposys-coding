import { query } from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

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
             ((SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) + 
              (SELECT COUNT(*) FROM test_mcq_questions WHERE test_id = t.id)) AS question_count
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

    // Helper to shuffle array
    const shuffleArray = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const asgnRes = await query(
      'SELECT * FROM test_assignments WHERE test_id = ? AND user_id = ?',
      [id, userId]
    );
    const asgn = asgnRes.rows[0];
    if (!asgn) throw new AppError('Test not assigned to you', 403);
    if (asgn.status === 'terminated') throw new AppError('Your test access has been terminated', 403);

    const testRes = await query('SELECT * FROM tests WHERE id = ? AND is_published = 1', [id]);
    const test = testRes.rows[0];
    if (!test) throw new AppError('Test not found', 404);

    const now = new Date();
    if (test.start_time && now < new Date(test.start_time)) {
      throw new AppError(`This test is scheduled to start at ${new Date(test.start_time).toLocaleString()}`, 403);
    }
    if (test.end_time && now > new Date(test.end_time)) {
      throw new AppError('This test window has closed', 403);
    }

    // Load all linked coding questions
    const codingQuestionsRes = await query(`
      SELECT q.id, q.title, q.description, q.constraints, q.input_format, q.output_format,
             q.sample_input, q.sample_output, q.explanation, q.difficulty, q.tags,
             q.time_limit_ms, q.memory_limit_mb, q.starter_code, 'coding' as type,
             tq.question_order, tq.marks
      FROM test_questions tq JOIN questions q ON tq.question_id = q.id
      WHERE tq.test_id = ?`, [id]);

    // Load all linked MCQ questions
    const mcqQuestionsRes = await query(`
      SELECT q.id, q.title, q.description, q.difficulty, q.tags,
             'mcq' as type, q.options, q.correct_answer,
             tmq.question_order, tmq.marks
      FROM test_mcq_questions tmq JOIN mcq_questions q ON tmq.mcq_question_id = q.id
      WHERE tmq.test_id = ?`, [id]);

    const mcqs = mcqQuestionsRes.rows.map(q => ({
      ...q,
      options: parseJSONField(q.options) || [],
      tags: parseJSONField(q.tags) || []
    }));

    const codings = codingQuestionsRes.rows.map(q => ({
      ...q,
      starter_code: parseJSONField(q.starter_code) || {},
      tags: parseJSONField(q.tags) || []
    }));

    const allQuestions = [...mcqs, ...codings];

    let mcqOrder = parseJSONField(asgn.mcq_order) || [];
    let codingOrder = parseJSONField(asgn.coding_order) || [];
    let currentSection = asgn.current_section || 'mcq';
    let sectionStartedAt = asgn.section_started_at ? new Date(asgn.section_started_at) : null;

    const currentMcqIds = mcqs.map(q => q.id);
    const currentCodingIds = codings.map(q => q.id);

    const mcqMismatch = !asgn.mcq_order || 
      mcqOrder.length !== currentMcqIds.length || 
      !mcqOrder.every(id => currentMcqIds.includes(id));

    const codingMismatch = !asgn.coding_order || 
      codingOrder.length !== currentCodingIds.length || 
      !codingOrder.every(id => currentCodingIds.includes(id));

    if (asgn.status === 'assigned' || asgn.status === 'pending' || mcqMismatch || codingMismatch) {
      let shuffledMcqIds = mcqOrder;
      if (mcqMismatch) {
        shuffledMcqIds = shuffleArray(currentMcqIds);
      }
      let shuffledCodingIds = codingOrder;
      if (codingMismatch) {
        shuffledCodingIds = shuffleArray(currentCodingIds);
      }
      
      const nextStatus = (asgn.status === 'assigned' || asgn.status === 'pending') ? 'in_progress' : asgn.status;
      const nextStartedAt = asgn.started_at || new Date();
      // Determine initial section: MCQ first if present, otherwise Coding
      let nextSection = asgn.current_section;
      if (asgn.status === 'assigned' || asgn.status === 'pending') {
        nextSection = shuffledMcqIds.length > 0 ? 'mcq' : 'coding';
      } else if (shuffledMcqIds.length > 0 && asgn.current_section === 'coding' && mcqOrder.length === 0) {
        nextSection = 'mcq';
      } else if (!nextSection) {
        nextSection = shuffledMcqIds.length > 0 ? 'mcq' : 'coding';
      }
      const nextSectionStartedAt = asgn.section_started_at || new Date();

      await query(
        `UPDATE test_assignments 
         SET status = ?, 
             started_at = ?, 
             mcq_order = ?, 
             coding_order = ?, 
             current_section = ?, 
             section_started_at = ? 
         WHERE test_id = ? AND user_id = ?`,
        [
          nextStatus, 
          nextStartedAt, 
          JSON.stringify(shuffledMcqIds), 
          JSON.stringify(shuffledCodingIds), 
          nextSection, 
          nextSectionStartedAt, 
          id, 
          userId
        ]
      );

      mcqOrder = shuffledMcqIds;
      codingOrder = shuffledCodingIds;
      currentSection = nextSection;
      sectionStartedAt = nextSectionStartedAt;
    }

    // Timing calculation
    const limitMinutes = currentSection === 'mcq' 
      ? (test.mcq_duration_minutes || test.duration_minutes || 30) 
      : (test.coding_duration_minutes || test.duration_minutes || 60);

    const elapsedSeconds = sectionStartedAt ? Math.floor((new Date() - sectionStartedAt) / 1000) : 0;
    let sectionTimeRemaining = (limitMinutes * 60) - elapsedSeconds;

    if (sectionTimeRemaining <= 0) {
      sectionTimeRemaining = 0;
      // Auto-transition Section 1 (MCQ) to Section 2 (Coding) if time is up
      if (currentSection === 'mcq' && codingOrder.length > 0) {
        await query(
          `UPDATE test_assignments 
           SET current_section = 'coding', section_started_at = $1 
           WHERE test_id = $2 AND user_id = $3`,
          [new Date(), id, userId]
        );
        currentSection = 'coding';
        sectionStartedAt = new Date();
        sectionTimeRemaining = (test.coding_duration_minutes || test.duration_minutes || 60) * 60;
      }
    }

    // Filter questions based on active section and candidate-specific jumbled order
    const activeIds = currentSection === 'mcq' ? mcqOrder : codingOrder;
    const sortedQuestions = activeIds.map(qid => {
      const original = allQuestions.find(q => q.id === qid);
      if (!original) return null;
      return original;
    }).filter(Boolean);

    res.json({ 
      success: true, 
      test, 
      questions: sortedQuestions, 
      current_section: currentSection, 
      section_time_remaining: sectionTimeRemaining 
    });
  } catch (err) { next(err); }
};

// ── Get results ────────────────────────────────────────────
export const getResults = async (req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT ta.final_score, ta.completed_at, ta.time_taken_minutes, ta.status,
             t.title AS test_title, t.pass_score, t.id AS test_id,
             ((SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) + 
              (SELECT COUNT(*) FROM test_mcq_questions WHERE test_id = t.id)) AS question_count,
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
    const [summaryRows, submissionRows, mcqSubmissions] = await Promise.all([
      query(`
        SELECT ta.final_score, ta.completed_at, ta.time_taken_minutes, ta.status,
               t.title AS test_title, t.pass_score, t.id AS test_id,
                ((SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) + 
                 (SELECT COUNT(*) FROM test_mcq_questions WHERE test_id = t.id)) AS question_count
        FROM test_assignments ta JOIN tests t ON ta.test_id = t.id
        WHERE ta.user_id = ? AND ta.test_id = ? AND ta.status IN ('completed','terminated')
        LIMIT 1`, [req.user.id, id]),
      query(`
        SELECT s.id AS submission_id, s.question_id, s.status, s.score, s.test_cases_passed, s.total_test_cases,
               q.title AS question_title, tq.marks AS max_score
        FROM submissions s
        JOIN questions q ON s.question_id = q.id
        JOIN test_questions tq ON s.question_id = tq.question_id AND s.test_id = tq.test_id
        WHERE s.test_id = ? AND s.user_id = ? AND s.is_final = 1
        ORDER BY q.title ASC`, [id, req.user.id]),
      query(`
        SELECT ms.question_id, ms.is_correct,
               q.title AS question_title, tq.marks AS max_score
        FROM mcq_submissions ms
        JOIN mcq_questions q ON ms.question_id = q.id
        JOIN test_mcq_questions tq ON ms.question_id = tq.mcq_question_id AND ms.test_id = tq.test_id
        WHERE ms.test_id = ? AND ms.user_id = ?
        ORDER BY q.title ASC`, [id, req.user.id]),
    ]);

    if (!summaryRows.rows[0]) {
      throw new AppError('Result not found', 404);
    }

    const submissionIds = submissionRows.rows.map((row) => row.submission_id);
    let codingResults = [];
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

      codingResults = submissionRows.rows.map((submission) => ({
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

    const mcqResults = mcqSubmissions.rows.map((sub) => ({
      question_id: sub.question_id,
      label: sub.question_title,
      status: sub.is_correct ? 'accepted' : 'wrong_answer',
      score: sub.is_correct ? sub.max_score : 0,
      max_score: sub.max_score,
      passed: sub.is_correct ? 1 : 0,
      total: 1,
      results: [],
    }));

    const results = [...mcqResults, ...codingResults];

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

// ── Submit MCQ Section and Transition ──────────────────────
export const submitMcqSection = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const { answers } = req.body; // array of { questionId, selectedOption }
    const userId = req.user.id;

    // Verify assignment exists and is in MCQ section
    const asgnRes = await query(
      'SELECT * FROM test_assignments WHERE test_id = ? AND user_id = ?',
      [testId, userId]
    );
    const asgn = asgnRes.rows[0];
    if (!asgn) throw new AppError('Assignment not found', 404);
    if (asgn.current_section !== 'mcq') {
      throw new AppError('MCQ section already submitted or active section is not MCQ', 400);
    }

    // Save each MCQ submission
    for (const ans of (answers || [])) {
      const { questionId, selectedOption } = ans;
      // Get correct answer from DB
      const qRes = await query('SELECT correct_answer FROM mcq_questions WHERE id = ?', [questionId]);
      const correct = qRes.rows[0]?.correct_answer;
      const isCorrect = String(selectedOption) === String(correct) ? 1 : 0;

      await query(`
        INSERT INTO mcq_submissions (id, test_id, user_id, question_id, selected_option, is_correct)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON DUPLICATE KEY UPDATE selected_option = VALUES(selected_option), is_correct = VALUES(is_correct)
      `, [uuidv4(), testId, userId, questionId, selectedOption, isCorrect]);
    }

    // Transition to coding section (or complete if no coding section)
    const testRes = await query('SELECT * FROM tests WHERE id = ?', [testId]);
    const test = testRes.rows[0];

    const codingOrder = parseJSONField(asgn.coding_order) || [];
    if (codingOrder.length > 0) {
      await query(
        `UPDATE test_assignments 
         SET current_section = 'coding', section_started_at = $1 
         WHERE test_id = $2 AND user_id = $3`,
        [new Date(), testId, userId]
      );
      res.json({ success: true, nextSection: 'coding' });
    } else {
      // If no coding questions exist, complete the test immediately!
      // Score the test based on the fraction of MCQ questions answered correctly
      const mcqStatsQuery = await query(`
        SELECT 
          (SELECT COUNT(*) FROM test_mcq_questions WHERE test_id = ?) AS total_mcqs,
          (SELECT COUNT(*) 
           FROM mcq_submissions ms
           JOIN test_mcq_questions tq ON ms.question_id = tq.mcq_question_id AND ms.test_id = tq.test_id
           WHERE ms.test_id = ? AND ms.user_id = ? AND ms.is_correct = 1) AS correct_mcqs
      `, [testId, testId, userId]);

      const totalMcqQuestions = Number(mcqStatsQuery.rows[0]?.total_mcqs || 0);
      const correctMcqQuestions = Number(mcqStatsQuery.rows[0]?.correct_mcqs || 0);
      const finalScore = totalMcqQuestions > 0 ? Math.round((correctMcqQuestions / totalMcqQuestions) * 100) : 0;

      await query(
        `UPDATE test_assignments 
         SET status = 'completed', completed_at = $1, final_score = $2 
         WHERE test_id = $3 AND user_id = $4`,
        [new Date(), finalScore, testId, userId]
      );
      res.json({ success: true, nextSection: 'completed', score: finalScore });
    }
  } catch (err) { next(err); }
};
