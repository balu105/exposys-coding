import { query, getClient } from '../../config/db.js';
import { sendTestAssignmentEmail } from '../../services/emailService.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const parseJSONField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

const formatMySQLDateTime = (value) => {
  if (!value) return null;
  if (typeof value !== 'string') value = String(value);

  const localIsoMatch = value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/);
  if (localIsoMatch && !localIsoMatch[1]) {
    const formatted = value.replace('T', ' ').replace(/\.\d+$/, '');
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(formatted)) {
      return `${formatted}:00`;
    }
    return formatted;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace('T', ' ');
};

export const getTests = async (req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT t.*,
        ((SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) + 
         (SELECT COUNT(*) FROM test_mcq_questions WHERE test_id = t.id)) AS question_count,
        (SELECT COUNT(*) FROM test_assignments WHERE test_id = t.id) AS candidate_count,
        a.full_name AS created_by_name
      FROM tests t LEFT JOIN admins a ON t.created_by = a.id
      ORDER BY t.created_at DESC`);
    res.json({ success: true, tests: rows });
  } catch (err) { next(err); }
};

export const getTest = async (req, res, next) => {
  try {
    const testRes = await query('SELECT * FROM tests WHERE id = $1', [req.params.id]);
    if (!testRes.rows[0]) throw new AppError('Test not found', 404);

    // Select coding questions
    const codingQuestionsRes = await query(
      `SELECT tq.*, q.title, q.difficulty, 'coding' as type 
       FROM test_questions tq 
       JOIN questions q ON tq.question_id = q.id 
       WHERE tq.test_id = $1 
       ORDER BY tq.question_order`,
      [req.params.id]
    );

    // Select MCQ questions
    const mcqQuestionsRes = await query(
      `SELECT tmq.*, q.title, q.difficulty, 'mcq' as type, q.options, q.correct_answer 
       FROM test_mcq_questions tmq 
       JOIN mcq_questions q ON tmq.mcq_question_id = q.id 
       WHERE tmq.test_id = $1 
       ORDER BY tmq.question_order`,
      [req.params.id]
    );

    const questions = [
      ...codingQuestionsRes.rows,
      ...mcqQuestionsRes.rows.map(q => ({ ...q, options: parseJSONField(q.options) || [] }))
    ];

    res.json({ success: true, test: testRes.rows[0], questions });
  } catch (err) { next(err); }
};

export const getTestCandidates = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, u.college_name,
              ta.final_score AS score, ta.status, ta.time_taken_minutes,
              ta.started_at, ta.completed_at
       FROM test_assignments ta
       JOIN users u ON ta.user_id = u.id
       WHERE ta.test_id = $1
       ORDER BY ta.final_score DESC, ta.completed_at ASC`,
      [id]
    );
    res.json({ success: true, candidates: rows });
  } catch (err) { next(err); }
};

export const createTest = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { title, description, duration_minutes, allowed_languages, start_time,
            end_time, proctoring_enabled, is_published, pass_score, instructions,
            question_ids, candidate_emails, mcq_duration_minutes, coding_duration_minutes } = req.body;

    if (!title) throw new AppError('Title is required');
    if (!question_ids?.length) throw new AppError('Select at least one question');

    // Split selected IDs into Coding IDs and MCQ IDs by checking both tables
    const codingIds = [];
    const mcqIds = [];
    
    for (const qid of question_ids) {
      const checkCoding = await client.query('SELECT id FROM questions WHERE id = $1 AND is_active = TRUE', [qid]);
      if (checkCoding.rows.length > 0) {
        codingIds.push(qid);
      } else {
        const checkMcq = await client.query('SELECT id FROM mcq_questions WHERE id = $1 AND is_active = TRUE', [qid]);
        if (checkMcq.rows.length > 0) {
          mcqIds.push(qid);
        } else {
          throw new AppError(`Selected question ${qid} was not found in the active question bank`, 400);
        }
      }
    }

    const testId = uuidv4();
    const formattedStartTime = formatMySQLDateTime(start_time);
    const formattedEndTime = formatMySQLDateTime(end_time);

    await client.query(
      `INSERT INTO tests (id, title, description, duration_minutes, allowed_languages, start_time, end_time,
       proctoring_enabled, is_published, pass_score, instructions, created_by, mcq_duration_minutes, coding_duration_minutes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [testId, title, description, duration_minutes || 60, JSON.stringify(allowed_languages || ['python']),
       formattedStartTime, formattedEndTime, proctoring_enabled !== false,
       is_published || false, pass_score || 40, instructions || null, req.user.id,
       mcq_duration_minutes || 0, coding_duration_minutes || 0]
    );

    const { rows: [test] } = await client.query('SELECT * FROM tests WHERE id = $1', [testId]);

    // Link coding questions to test_questions
    for (let i = 0; i < codingIds.length; i++) {
      await client.query(
        'INSERT INTO test_questions (id, test_id, question_id, question_order) VALUES ($1,$2,$3,$4)',
        [uuidv4(), test.id, codingIds[i], i + 1]
      );
    }

    // Link MCQ questions to test_mcq_questions
    for (let i = 0; i < mcqIds.length; i++) {
      await client.query(
        'INSERT INTO test_mcq_questions (id, test_id, mcq_question_id, question_order) VALUES ($1,$2,$3,$4)',
        [uuidv4(), test.id, mcqIds[i], i + 1]
      );
    }

    // Assign candidates by email
    if (candidate_emails) {
      const emails = candidate_emails.split(',').map(e => e.trim()).filter(Boolean);
      for (const email of emails) {
        const { rows: [user] } = await client.query('SELECT id, full_name FROM users WHERE email = $1', [email]);
        if (user) {
          await client.query(
            'INSERT IGNORE INTO test_assignments (test_id, user_id) VALUES ($1,$2)',
            [test.id, user.id]
          );
          await client.query(
            `INSERT INTO notifications (user_id, type, title, message)
             VALUES ($1,'test_assigned','New Test Assigned',$2)`,
            [user.id, `You have been assigned: ${title}`]
          );
          sendTestAssignmentEmail(email, user.full_name, title, start_time).catch(err => {
            console.error("Test assignment email sending failed:", err.message);
          });
        }
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, test });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
};

const parseCsv = (csvText) => {
  const rows = csvText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (rows.length === 0) return [];
  const splitLine = (line) => line.match(/(?:"([^"]*)"|[^,])+/g)?.map(v => v.replace(/^"|"$/g, '').trim()) || [];
  const headers = splitLine(rows[0]).map(col => col.trim().toLowerCase());
  return rows.slice(1).map((line) => {
    const values = splitLine(line);
    const row = {};
    headers.forEach((key, idx) => {
      row[key] = values[idx] ? values[idx].trim() : '';
    });
    return row;
  });
};

export const assignCandidatesByCsv = async (req, res, next) => {
  try {
    const { id } = req.params;
    const testRes = await query('SELECT * FROM tests WHERE id = $1', [id]);
    if (!testRes.rows[0]) throw new AppError('Test not found', 404);

    if (!req.file || !req.file.buffer) {
      throw new AppError('CSV file is required', 400);
    }

    const csvText = req.file.buffer.toString('utf8');
    const rows = parseCsv(csvText);

    if (!rows.length) {
      throw new AppError('CSV file must have at least one row of candidate data', 400);
    }

    const emailsToAssign = new Set();
    for (const row of rows) {
      const email = (row.email || '').trim().toLowerCase();
      if (email) emailsToAssign.add(email);
    }

    if (emailsToAssign.size === 0) {
      throw new AppError('No candidate emails found in CSV', 400);
    }

    const emailList = Array.from(emailsToAssign);
    const placeholders = emailList.map((_, index) => `$${index + 1}`).join(',');
    const { rows: users } = await query(
      `SELECT id, email, full_name FROM users WHERE LOWER(email) IN (${placeholders})`,
      emailList
    );

    if (!users.length) {
      throw new AppError('No registered users matched the provided candidate emails', 404);
    }

    let assigned = 0;
    for (const user of users) {
      await query('INSERT INTO test_assignments (test_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, user.id]);
      try {
        await sendTestAssignmentEmail(user.email, user.full_name, testRes.rows[0].title, testRes.rows[0].start_time);
      } catch {
        // ignore email failures
      }
      assigned += 1;
    }

    res.json({ success: true, assigned, message: `${assigned} candidates assigned from CSV` });
  } catch (err) {
    next(err);
  }
};

export const updateTest = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const { title, description, duration_minutes, is_published, proctoring_enabled,
            start_time, end_time, pass_score, instructions, mcq_duration_minutes, coding_duration_minutes, question_ids } = req.body;

    const { rows: [existingTest] } = await client.query('SELECT * FROM tests WHERE id = $1', [id]);
    if (!existingTest) throw new AppError('Test not found', 404);

    const titleVal = title !== undefined ? title : existingTest.title;
    const descriptionVal = description !== undefined ? description : existingTest.description;
    const durationMinutesVal = duration_minutes !== undefined ? duration_minutes : existingTest.duration_minutes;
    const isPublishedVal = is_published !== undefined ? is_published : existingTest.is_published;
    const proctoringEnabledVal = proctoring_enabled !== undefined ? proctoring_enabled : existingTest.proctoring_enabled;
    const passScoreVal = pass_score !== undefined ? pass_score : existingTest.pass_score;
    const instructionsVal = instructions !== undefined ? instructions : existingTest.instructions;
    const mcqDurationMinutesVal = mcq_duration_minutes !== undefined ? mcq_duration_minutes : existingTest.mcq_duration_minutes;
    const codingDurationMinutesVal = coding_duration_minutes !== undefined ? coding_duration_minutes : existingTest.coding_duration_minutes;

    let formattedStartTime = existingTest.start_time;
    if (start_time !== undefined) {
      formattedStartTime = start_time ? formatMySQLDateTime(start_time) : null;
    }

    let formattedEndTime = existingTest.end_time;
    if (end_time !== undefined) {
      formattedEndTime = end_time ? formatMySQLDateTime(end_time) : null;
    }

    await client.query(
      `UPDATE tests SET title=$1, description=$2, duration_minutes=$3, is_published=$4,
       proctoring_enabled=$5, start_time=$6, end_time=$7, pass_score=$8, instructions=$9,
       mcq_duration_minutes=$10, coding_duration_minutes=$11, updated_at=NOW()
       WHERE id=$12`,
      [
        titleVal, descriptionVal, durationMinutesVal, isPublishedVal !== false,
        proctoringEnabledVal !== false, formattedStartTime, formattedEndTime,
        passScoreVal, instructionsVal, mcqDurationMinutesVal, codingDurationMinutesVal, id
      ]
    );

    // Update questions mappings if provided
    if (question_ids) {
      await client.query('DELETE FROM test_questions WHERE test_id = $1', [id]);
      await client.query('DELETE FROM test_mcq_questions WHERE test_id = $1', [id]);

      const codingIds = [];
      const mcqIds = [];
      
      for (const qid of question_ids) {
        const checkCoding = await client.query('SELECT id FROM questions WHERE id = $1 AND is_active = TRUE', [qid]);
        if (checkCoding.rows.length > 0) {
          codingIds.push(qid);
        } else {
          const checkMcq = await client.query('SELECT id FROM mcq_questions WHERE id = $1 AND is_active = TRUE', [qid]);
          if (checkMcq.rows.length > 0) {
            mcqIds.push(qid);
          }
        }
      }

      // Link coding questions
      for (let i = 0; i < codingIds.length; i++) {
        await client.query(
          'INSERT INTO test_questions (id, test_id, question_id, question_order) VALUES ($1,$2,$3,$4)',
          [uuidv4(), id, codingIds[i], i + 1]
        );
      }

      // Link MCQ questions
      for (let i = 0; i < mcqIds.length; i++) {
        await client.query(
          'INSERT INTO test_mcq_questions (id, test_id, mcq_question_id, question_order) VALUES ($1,$2,$3,$4)',
          [uuidv4(), id, mcqIds[i], i + 1]
        );
      }
    }

    const { rows: [test] } = await client.query('SELECT * FROM tests WHERE id = $1', [id]);
    if (!test) throw new AppError('Test not found', 404);

    await client.query('COMMIT');
    res.json({ success: true, test });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
};

export const deleteTest = async (req, res, next) => {
  try {
    const { rows: [test] } = await query('SELECT id FROM tests WHERE id = $1', [req.params.id]);
    if (!test) throw new AppError('Test not found', 404);

    await query('DELETE FROM tests WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Test deleted' });
  } catch (err) { next(err); }
};

export const assignCandidates = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { emails } = req.body;
    const testRes = await query('SELECT * FROM tests WHERE id = $1', [id]);
    if (!testRes.rows[0]) throw new AppError('Test not found', 404);

    let assigned = 0;
    for (const email of emails) {
      const { rows: [user] } = await query('SELECT id, full_name FROM users WHERE email = $1', [email.trim()]);
      if (user) {
        await query('INSERT IGNORE INTO test_assignments (test_id, user_id) VALUES ($1,$2)', [id, user.id]);
        sendTestAssignmentEmail(email, user.full_name, testRes.rows[0].title, testRes.rows[0].start_time).catch(err => {
          console.error("Test assignment email sending failed:", err.message);
        });
        assigned++;
      }
    }
    res.json({ success: true, assigned, message: `${assigned} candidates assigned` });
  } catch (err) { next(err); }
};
