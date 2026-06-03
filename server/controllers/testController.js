import { query, getClient } from '../config/db.js';
import { sendTestAssignmentEmail } from '../services/emailService.js';
import { AppError } from '../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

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
        (SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) AS question_count,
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
    const questionsRes = await query(
      `SELECT tq.*, q.title, q.difficulty FROM test_questions tq JOIN questions q ON tq.question_id = q.id WHERE tq.test_id = $1 ORDER BY tq.question_order`,
      [req.params.id]
    );
    res.json({ success: true, test: testRes.rows[0], questions: questionsRes.rows });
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
            question_ids, candidate_emails } = req.body;

    if (!title) throw new AppError('Title is required');
    if (!question_ids?.length) throw new AppError('Select at least one question');

    // Validate all questions exist and are active in the question bank
    const placeholders = question_ids.map((_, i) => `$${i + 1}`).join(',');
    const { rows: validQuestions } = await client.query(
      `SELECT id FROM questions WHERE id IN (${placeholders}) AND is_active = TRUE`,
      question_ids
    );
    
    if (validQuestions.length !== question_ids.length) {
      throw new AppError('One or more selected questions are not in the active question bank', 400);
    }

    const testId = uuidv4();
    const formattedStartTime = formatMySQLDateTime(start_time);
    const formattedEndTime = formatMySQLDateTime(end_time);

    await client.query(
      `INSERT INTO tests (id, title, description, duration_minutes, allowed_languages, start_time, end_time,
       proctoring_enabled, is_published, pass_score, instructions, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [testId, title, description, duration_minutes || 60, JSON.stringify(allowed_languages || ['python']),
       formattedStartTime, formattedEndTime, proctoring_enabled !== false,
       is_published || false, pass_score || 40, instructions || null, req.user.id]
    );

    const { rows: [test] } = await client.query('SELECT * FROM tests WHERE id = $1', [testId]);

    // Link questions
    for (let i = 0; i < question_ids.length; i++) {
      await client.query(
        'INSERT INTO test_questions (test_id, question_id, question_order) VALUES ($1,$2,$3)',
        [test.id, question_ids[i], i + 1]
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
          try { await sendTestAssignmentEmail(email, user.full_name, title, start_time); } catch {}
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
        // ignore email delivery failures
      }
      assigned += 1;
    }

    res.json({ success: true, assigned, message: `${assigned} candidates assigned from CSV` });
  } catch (err) {
    next(err);
  }
};

export const updateTest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, duration_minutes, is_published, proctoring_enabled,
            start_time, end_time, pass_score, instructions } = req.body;
    const formattedStartTime = formatMySQLDateTime(start_time);
    const formattedEndTime = formatMySQLDateTime(end_time);

    await query(
      `UPDATE tests SET title=COALESCE($1,title), description=COALESCE($2,description),
       duration_minutes=COALESCE($3,duration_minutes), is_published=COALESCE($4,is_published),
       proctoring_enabled=COALESCE($5,proctoring_enabled), start_time=COALESCE($6,start_time),
       end_time=COALESCE($7,end_time), pass_score=COALESCE($8,pass_score),
       instructions=COALESCE($9,instructions), updated_at=NOW()
       WHERE id=$10`,
      [title, description, duration_minutes, is_published, proctoring_enabled, formattedStartTime, formattedEndTime, pass_score, instructions, id]
    );
    const { rows: [test] } = await query('SELECT * FROM tests WHERE id = $1', [id]);
    if (!test) throw new AppError('Test not found', 404);
    res.json({ success: true, test });
  } catch (err) { next(err); }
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
        try { await sendTestAssignmentEmail(email, user.full_name, testRes.rows[0].title, testRes.rows[0].start_time); } catch {}
        assigned++;
      }
    }
    res.json({ success: true, assigned, message: `${assigned} candidates assigned` });
  } catch (err) { next(err); }
};
