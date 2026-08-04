import { query } from '../../config/db.js';
import compilerService from '../compiler/compilerService.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { enqueueSubmission } from '../../queues/submissionQueueService.js';
import { v4 as uuidv4 } from 'uuid';

const parseJSONField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

const safeTruncate = (val, maxLen = 60000) => {
  if (val === null || val === undefined) return null;
  const str = typeof val === 'string' ? val : String(val);
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen) + '... (truncated)';
};

const addCaseLabels = (results) => results.map((result, idx) => ({
  ...result,
  label: result.label || `Test Case ${idx + 1}`,
}));

const getSubmittedCode = (allCode, questionId, language) => {
  const value = allCode?.[questionId];
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return value[language] || Object.values(value).find((code) => typeof code === 'string' && code.trim()) || '';
  }
  return '';
};

// ── Run code (test run, no save) ──────────────────────────
export const runCode = async (req, res, next) => {
  try {
    const { code, language, testId, questionId, stdin, expected, autoSave } = req.body;
    if (!code || !language) throw new AppError('Code and language required');

    // Auto-save: just acknowledge
    if (autoSave) {
      return res.json({ success: true, message: 'Auto-saved' });
    }

    // Industry-level RUN: if questionId (and testId) provided, run only sample tests from DB
    if (questionId) {
      const qRes = await query('SELECT sample_input, sample_output, time_limit_ms FROM questions WHERE id=$1', [questionId]);
      const q = qRes.rows[0];
      if (!q) throw new AppError('Question not found', 404);

      const testCases = [];
      if (q.sample_input !== undefined && q.sample_output !== undefined) {
        testCases.push({ input: q.sample_input, expected_output: q.sample_output, is_hidden: false, label: 'Sample Test Case' });
      }

      // If no explicit sample provided, but stdin + expected were passed, allow single-run fallback
      if (testCases.length === 0 && (stdin !== undefined || expected !== undefined)) {
        const single = { input: stdin || '', expected_output: expected || '', is_hidden: false, label: 'Ad-hoc Input' };
        testCases.push(single);
      }

      if (testCases.length === 0) {
        // Nothing to run
        return res.json({ success: true, message: 'No sample test cases defined for this question' });
      }

      const { passed, total, results } = await compilerService.runAgainstTestCases({ code, language, testCases });

      const hasCompileError = results.some(r => r.status === 'compile_error');
      const hasRuntimeError = results.some(r => r.status === 'runtime_error');
      const hasTimeLimit = results.some(r => r.status === 'time_limit_exceeded');
      const hasMemoryLimit = results.some(r => r.status === 'memory_limit_exceeded');
      
      let status = passed === total ? 'accepted' : 'wrong_answer';
      if (hasCompileError) status = 'compile_error';
      else if (hasRuntimeError) status = 'runtime_error';
      else if (hasTimeLimit) status = 'time_limit_exceeded';
      else if (hasMemoryLimit) status = 'memory_limit_exceeded';

      // Return detailed debugging information for RUN (sample tests only)
      return res.json({
        success: true,
        type: 'run',
        passed,
        total,
        test_cases_passed: passed,
        total_test_cases: total,
        status,
        results: results.map((r) => ({
          label: r.label || `Test Case ${r.test_case_index + 1}`,
          input: r.input,
          expected_output: r.expected_output,
          actual_output: r.actual_output,
          passed: r.passed,
          time_ms: r.time_ms,
          memory_kb: r.memory_kb,
          error_message: r.error_message || null,
          status: r.status,
        })),
      });
    }

    // Default ad-hoc run (keep legacy behavior) - executes code with provided stdin
    const result = await compilerService.executeCode({ code, language, stdin: stdin || '' });

    if (expected !== undefined) {
      const normalize = (output) => (output || '').replace(/\r/g, '').trim();
      const actual = normalize(result.stdout);
      const exp = normalize(expected);
      const passed = actual === exp;

      result.status = passed ? 'accepted' : 'wrong_answer';
      result.test_cases_passed = passed ? 1 : 0;
      result.total_test_cases = 1;
      result.actualOutput = actual;
      result.expectedOutput = exp;
    }

    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

// ── Submit code against test cases ────────────────────────
export const submitCode = async (req, res, next) => {
  try {
    const { code, language, testId, questionId, isFinal, allCode } = req.body;
    const userId = req.user.id;

    if (!testId) {
      throw new AppError('testId is required', 400);
    }
    if (!isFinal && !questionId) {
      throw new AppError('questionId is required for question submission', 400);
    }

      // Final submission — score all questions
      if (isFinal) {
        const qRes = await query(
          "SELECT tq.question_id, tq.marks, q.sample_input, q.sample_output, q.hidden_test_cases, q.time_limit_ms FROM test_questions tq JOIN questions q ON tq.question_id = q.id WHERE tq.test_id = $1",
          [testId]
        );
        let totalScore = 0;
        let maxScore = 0;
        let totalPassed = 0;
        let totalCases = 0;
        const breakdown = [];

        for (const q of qRes.rows) {
          const submittedCode = getSubmittedCode(allCode, q.question_id, language);
          maxScore += q.marks;
          if (!submittedCode?.trim()) {
            breakdown.push({
              question_id: q.question_id,
              score: 0,
              max_score: q.marks,
              passed: 0,
              total: 0,
              status: 'not_attempted',
            });
            continue;
          }

          let testCases = parseJSONField(q.hidden_test_cases) || [];
          if (!Array.isArray(testCases)) testCases = [];

          if (testCases.length === 0 && q.sample_input && q.sample_output) {
            testCases.push({
              input: q.sample_input,
              expected_output: q.sample_output,
              is_hidden: false,
              label: 'Sample Test Case'
            });
          }

          if (testCases.length === 0) {
            totalScore += q.marks;
            breakdown.push({
              question_id: q.question_id,
              score: q.marks,
              max_score: q.marks,
              passed: 0,
              total: 0,
              status: 'accepted',
              results: [],
            });
            continue;
          }

          const { passed, total, results = [] } = await compilerService.runAgainstTestCases({ code: submittedCode, language, testCases });
          const qScore = Math.round((passed / total) * q.marks);
          const status = passed === total ? 'accepted' : 'wrong_answer';
          totalScore += qScore;
          totalPassed += passed;
          totalCases += total;

          const submissionId = uuidv4();
          await query(
            `INSERT INTO submissions (id, test_id, user_id, question_id, code, language, status, score, test_cases_passed, total_test_cases, is_final)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE)`,
            [submissionId, testId, userId, q.question_id, submittedCode, language, status, qScore, passed, total]
          );

          for (const r of results) {
            await query(
              `INSERT INTO execution_results (submission_id, test_case_index, expected_output, actual_output, passed, time_ms, memory_kb, error_message, is_hidden)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
              [submissionId, r.test_case_index, r.expected_output, r.actual_output, r.passed, r.time_ms, r.memory_kb, r.error_message, r.is_hidden]
            );
          }

          // Prepare a summary that does NOT expose hidden inputs/outputs
          const safeResults = results.map((r) => ({
            test_case_index: r.test_case_index,
            label: r.label || `Test Case ${r.test_case_index + 1}`,
            passed: r.passed,
            time_ms: r.time_ms,
            memory_kb: r.memory_kb,
            error_message: r.error_message || null,
            is_hidden: r.is_hidden || false,
          }));

          breakdown.push({
            question_id: q.question_id,
            score: qScore,
            max_score: q.marks,
            passed,
            total,
            status,
            results: safeResults,
          });
        }

        // Calculate the score based on the number of coding and MCQ questions allocated to the student
        let totalCodingScoreFraction = 0;
        for (const item of breakdown) {
          if (item.status === 'accepted') {
            totalCodingScoreFraction += 1;
          } else if (item.status === 'not_attempted') {
            totalCodingScoreFraction += 0;
          } else {
            const fraction = item.total > 0 ? (item.passed / item.total) : 0;
            totalCodingScoreFraction += fraction;
          }
        }

        const mcqStatsQuery = await query(`
          SELECT 
            (SELECT COUNT(*) FROM test_mcq_questions WHERE test_id = $1) AS total_mcqs,
            (SELECT COUNT(*) 
             FROM mcq_submissions ms
             JOIN test_mcq_questions tq ON ms.question_id = tq.mcq_question_id AND ms.test_id = tq.test_id
             WHERE ms.test_id = $2 AND ms.user_id = $3 AND ms.is_correct = 1) AS correct_mcqs
        `, [testId, testId, userId]);

        const totalMcqQuestions = Number(mcqStatsQuery.rows[0]?.total_mcqs || 0);
        const correctMcqQuestions = Number(mcqStatsQuery.rows[0]?.correct_mcqs || 0);

        const totalCodingQuestions = qRes.rows.length;
        const totalAllocatedQuestions = totalCodingQuestions + totalMcqQuestions;
        const totalScoreObtained = totalCodingScoreFraction + correctMcqQuestions;

        const finalScore = totalAllocatedQuestions > 0 ? Math.round((totalScoreObtained / totalAllocatedQuestions) * 100) : 0;

        const { rows: [asgn] } = await query(
          'SELECT started_at, assigned_at FROM test_assignments WHERE test_id = $1 AND user_id = $2',
          [testId, userId]
        );
        const startTime = asgn ? (asgn.started_at || asgn.assigned_at) : new Date();
        const timeTakenMinutes = Math.max(0, Math.round((new Date() - new Date(startTime)) / 1000 / 60));

        await query(
          `UPDATE test_assignments
           SET status='completed',
               completed_at=$1,
               final_score=$2,
               time_taken_minutes=$3
           WHERE test_id=$4 AND user_id=$5`,
          [new Date(), finalScore, timeTakenMinutes, testId, userId]
        );

      await query(
        `INSERT INTO leaderboard (test_id, user_id, score, problems_solved, last_submission)
         VALUES ($1,$2,$3,$4,$5)
         ON DUPLICATE KEY UPDATE
           score=VALUES(score),
           problems_solved=VALUES(problems_solved),
           last_submission=VALUES(last_submission)`,
        [testId, userId, finalScore, breakdown.filter(item => item.status === 'accepted').length, new Date()]
      );

      await query(
        `INSERT INTO notifications (user_id, type, title, message, action_url)
         VALUES ($1,'result_ready','Result Ready',$2,'/results')`,
        [userId, `Your assessment result is ready. Final score: ${finalScore}%`]
      );

      let queuedJobId = null;
      if (process.env.ENABLE_REDIS === 'true') {
        try {
          queuedJobId = await enqueueSubmission({
            type: 'final_submission',
            userId,
            testId,
            allCode,
            language,
            finalScore,
            queuedAt: new Date().toISOString(),
          });
        } catch (queueErr) {
          console.error('[Submission] Queue error:', queueErr.message);
        }
      }

      return res.json({
        success: true,
        score: finalScore,
        final_score: finalScore,
        passed: totalPassed,
        total: totalCases,
        results: breakdown,
        message: 'Test submitted successfully',
        queued: Boolean(queuedJobId),
        queueJobId: queuedJobId || null,
      });
    }

    // Single question submission
    const qRes = await query(
      'SELECT q.sample_input, q.sample_output, q.hidden_test_cases, tq.marks FROM test_questions tq JOIN questions q ON tq.question_id = q.id WHERE tq.test_id=$1 AND tq.question_id=$2',
      [testId, questionId]
    );
    if (!qRes.rows[0]) throw new AppError('Question not found in test', 404);

    let testCases = parseJSONField(qRes.rows[0].hidden_test_cases) || [];
    if (!Array.isArray(testCases)) testCases = [];

    if (testCases.length === 0 && qRes.rows[0].sample_input && qRes.rows[0].sample_output) {
      testCases.push({
        input: qRes.rows[0].sample_input,
        expected_output: qRes.rows[0].sample_output,
        is_hidden: false,
        label: 'Sample Test Case'
      });
    }

    if (testCases.length === 0) {
      return res.json({ success: true, status: 'accepted', test_cases_passed: 0, total_test_cases: 0, score: qRes.rows[0].marks, results: [] });
    }

    const { passed, total, results } = await compilerService.runAgainstTestCases({ code, language, testCases });
    
    const hasCompileError = results.some(r => r.status === 'compile_error');
    const hasRuntimeError = results.some(r => r.status === 'runtime_error');
    const hasTimeLimit = results.some(r => r.status === 'time_limit_exceeded');
    const hasMemoryLimit = results.some(r => r.status === 'memory_limit_exceeded');
    
    let status = passed === total ? 'accepted' : 'wrong_answer';
    if (hasCompileError) status = 'compile_error';
    else if (hasRuntimeError) status = 'runtime_error';
    else if (hasTimeLimit) status = 'time_limit_exceeded';
    else if (hasMemoryLimit) status = 'memory_limit_exceeded';

    const score  = Math.round((passed / total) * qRes.rows[0].marks);

    const submissionId = uuidv4();
    await query(
      `INSERT INTO submissions (id, test_id, user_id, question_id, code, language, status, score, test_cases_passed, total_test_cases)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [submissionId, testId, userId, questionId, code, language, status, score, passed, total]
    );

    // Save per-case results
    for (const r of results) {
      await query(
        `INSERT INTO execution_results (submission_id, test_case_index, expected_output, actual_output, passed, time_ms, memory_kb, error_message, is_hidden)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          submissionId,
          r.test_case_index,
          safeTruncate(r.expected_output),
          safeTruncate(r.actual_output),
          r.passed,
          r.time_ms,
          r.memory_kb,
          safeTruncate(r.error_message),
          r.is_hidden
        ]
      );
    }

    // Build safe results for frontend: mask/omit hidden data
    const safeResults = results.map((r) => ({
      label: r.label || `Test Case ${r.test_case_index + 1}`,
      test_case_index: r.test_case_index,
      passed: r.passed,
      time_ms: r.time_ms,
      memory_kb: r.memory_kb,
      error_message: r.error_message || null,
      is_hidden: r.is_hidden || false,
      input: r.is_hidden ? '****' : r.input,
      expected_output: r.is_hidden ? '****' : r.expected_output,
      actual_output: r.is_hidden ? '****' : r.actual_output,
      status: r.status,
    }));

    res.json({ success: true, status, score, test_cases_passed: passed, total_test_cases: total,
      results: safeResults,
    });
  } catch (err) { next(err); }
};

// ── Submission history ─────────────────────────────────────
export const getHistory = async (req, res, next) => {
  try {
    const { testId, qId } = req.params;
    const { rows } = await query(
      'SELECT * FROM submissions WHERE test_id=$1 AND question_id=$2 AND user_id=$3 ORDER BY submitted_at DESC',
      [testId, qId, req.user.id]
    );
    res.json({ success: true, submissions: rows });
  } catch (err) { next(err); }
};

// ── Get all submissions (admin) ───────────────────────────
export const getAllSubmissions = async (req, res, next) => {
  try {
    const { testId, userId, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    let where = 'WHERE 1=1';
    if (testId) { params.push(testId); where += ` AND s.test_id = $${params.length}`; }
    if (userId) { params.push(userId); where += ` AND s.user_id = $${params.length}`; }
    params.push(parseInt(limit), offset);
    const { rows } = await query(
      `SELECT s.*, u.full_name, u.email, q.title AS question_title
       FROM submissions s
       JOIN users u ON s.user_id = u.id
       JOIN questions q ON s.question_id = q.id
       ${where}
       ORDER BY s.submitted_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ success: true, submissions: rows });
  } catch (err) { next(err); }
};
