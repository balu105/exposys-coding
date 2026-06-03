import { query } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const parseJSONField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

// ── Get all questions (with filter + pagination) ───────────
export const getQuestions = async (req, res, next) => {
  try {
    const { search = '', difficulty = '', page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const whereParams = [];
    let where = 'WHERE q.is_active = TRUE';

    if (search) { whereParams.push(`%${search}%`); where += ` AND (q.title LIKE $${whereParams.length} OR q.description LIKE $${whereParams.length})`; }
    if (difficulty) { whereParams.push(difficulty); where += ` AND q.difficulty = $${whereParams.length}`; }

    const countRes = await query(`SELECT COUNT(*) as count FROM questions q ${where}`, whereParams);
    
    // LIMIT/OFFSET must be inline in MySQL (not parameterized)
    const { rows } = await query(
      `SELECT q.id, q.title, q.difficulty, q.tags, q.time_limit_ms, q.memory_limit_mb,
              q.created_at, q.description
       FROM questions q ${where}
       ORDER BY q.created_at DESC
       LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`,
      whereParams
    );

    res.json({ success: true, questions: rows, total: parseInt(countRes.rows[0].count), page: parseInt(page) });
  } catch (err) { next(err); }
};

// ── Get single question ────────────────────────────────────
export const getQuestion = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM questions WHERE id = $1 AND is_active = TRUE', [req.params.id]);
    if (!rows[0]) throw new AppError('Question not found', 404);
    const question = rows[0];
    question.hidden_test_cases = parseJSONField(question.hidden_test_cases) || [];
    question.starter_code = parseJSONField(question.starter_code) || {};
    res.json({ success: true, question });
  } catch (err) { next(err); }
};

// ── Create question ────────────────────────────────────────
export const createQuestion = async (req, res, next) => {
  try {
    const { title, description, constraints, input_format, output_format,
            sample_input, sample_output, explanation, difficulty, tags,
            time_limit_ms, memory_limit_mb, starter_code, hidden_test_cases } = req.body;

    if (!title || !description) throw new AppError('Title and description required');
    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();

    const questionId = uuidv4();
    await query(
      `INSERT INTO questions (id, title, slug, description, constraints, input_format, output_format,
       sample_input, sample_output, explanation, difficulty, tags, time_limit_ms, memory_limit_mb,
       starter_code, hidden_test_cases, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [questionId, title, slug, description, constraints, input_format, output_format,
       sample_input, sample_output, explanation, difficulty || 'medium',
       JSON.stringify(tags || []), time_limit_ms || 2000, memory_limit_mb || 256,
       JSON.stringify(starter_code || {}), JSON.stringify(hidden_test_cases || []),
       req.user.id]
    );

    const { rows: [question] } = await query('SELECT * FROM questions WHERE id = $1', [questionId]);
    res.status(201).json({ success: true, question });
  } catch (err) { next(err); }
};

// ── Update question ────────────────────────────────────────
export const updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const immutableFields = ['id', 'created_by', 'created_at', 'updated_at', 'slug', 'is_active'];
    const keys   = Object.keys(fields).filter(k => !immutableFields.includes(k));
    if (keys.length === 0) throw new AppError('No fields to update');

    const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const values    = keys.map(k => typeof fields[k] === 'object' ? JSON.stringify(fields[k]) : fields[k]);

    await query(
      `UPDATE questions SET ${setClause}, updated_at = NOW() WHERE id = $${values.length + 1}`,
      [...values, id]
    );
    const { rows: [question] } = await query('SELECT * FROM questions WHERE id = $1', [id]);
    if (!question) throw new AppError('Question not found', 404);
    res.json({ success: true, question });
  } catch (err) { next(err); }
};

// ── Delete question ────────────────────────────────────────
export const deleteQuestion = async (req, res, next) => {
  try {
    const { rows: [question] } = await query('SELECT id FROM questions WHERE id = $1', [req.params.id]);
    if (!question) throw new AppError('Question not found', 404);

    await query('UPDATE questions SET is_active = FALSE, updated_at = NOW() WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Question deleted' });
  } catch (err) { next(err); }
};
