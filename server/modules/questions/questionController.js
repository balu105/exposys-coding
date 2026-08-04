import { query } from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const parseJSONField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

// ── Get all questions (with filter + pagination) ───────────
export const getQuestions = async (req, res, next) => {
  try {
    const { search = '', difficulty = '', type = '', page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // If type is not specified or set to 'all', fetch both tables and merge them
    if (!type || type === 'all') {
      const codingRes = await query(
        `SELECT q.id, q.title, q.difficulty, q.tags, q.time_limit_ms, q.memory_limit_mb, q.created_at, q.description, 'coding' as type
         FROM questions q WHERE q.is_active = TRUE`
      );
      const mcqRes = await query(
        `SELECT q.id, q.title, q.difficulty, q.tags, q.created_at, q.description, 'mcq' as type, q.options, q.correct_answer
         FROM mcq_questions q WHERE q.is_active = TRUE`
      );

      const codingRows = codingRes.rows.map(r => ({ ...r, tags: parseJSONField(r.tags) || [] }));
      const mcqRows = mcqRes.rows.map(r => ({
        ...r,
        tags: parseJSONField(r.tags) || [],
        options: parseJSONField(r.options) || []
      }));

      let allQuestions = [...codingRows, ...mcqRows];

      // Apply simple filtering in memory for combined endpoint
      if (search) {
        const searchLower = search.toLowerCase();
        allQuestions = allQuestions.filter(
          q => q.title.toLowerCase().includes(searchLower) || q.description?.toLowerCase().includes(searchLower)
        );
      }
      if (difficulty) {
        allQuestions = allQuestions.filter(q => q.difficulty === difficulty);
      }

      // Sort by creation date
      allQuestions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      // Paginate
      const total = allQuestions.length;
      const paginated = allQuestions.slice(offset, offset + parseInt(limit));

      res.json({ success: true, questions: paginated, total, page: parseInt(page) });
      return;
    }

    const table = type === 'mcq' ? 'mcq_questions' : 'questions';
    const whereParams = [];
    let where = 'WHERE q.is_active = TRUE';

    if (search) {
      whereParams.push(`%${search}%`);
      where += ` AND (q.title LIKE $${whereParams.length} OR q.description LIKE $${whereParams.length})`;
    }
    if (difficulty) {
      whereParams.push(difficulty);
      where += ` AND q.difficulty = $${whereParams.length}`;
    }

    const countRes = await query(`SELECT COUNT(*) as count FROM ${table} q ${where}`, whereParams);

    const cols = type === 'mcq'
      ? `q.id, q.title, q.difficulty, q.tags, q.created_at, q.description, 'mcq' as type, q.options, q.correct_answer`
      : `q.id, q.title, q.difficulty, q.tags, q.time_limit_ms, q.memory_limit_mb, q.created_at, q.description, 'coding' as type`;

    const { rows } = await query(
      `SELECT ${cols}
       FROM ${table} q ${where}
       ORDER BY q.created_at DESC
       LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`,
      whereParams
    );

    const formattedRows = rows.map(r => ({
      ...r,
      tags: parseJSONField(r.tags) || [],
      options: parseJSONField(r.options) || []
    }));

    res.json({ success: true, questions: formattedRows, total: parseInt(countRes.rows[0].count), page: parseInt(page) });
  } catch (err) { next(err); }
};

// ── Get single question ────────────────────────────────────
export const getQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check coding questions table first
    const codingRes = await query('SELECT * FROM questions WHERE id = $1 AND is_active = TRUE', [id]);
    if (codingRes.rows[0]) {
      const question = { ...codingRes.rows[0], type: 'coding' };
      question.hidden_test_cases = parseJSONField(question.hidden_test_cases) || [];
      question.starter_code = parseJSONField(question.starter_code) || {};
      question.tags = parseJSONField(question.tags) || [];
      return res.json({ success: true, question });
    }

    // Check mcq questions table second
    const mcqRes = await query('SELECT * FROM mcq_questions WHERE id = $1 AND is_active = TRUE', [id]);
    if (mcqRes.rows[0]) {
      const question = { ...mcqRes.rows[0], type: 'mcq' };
      question.options = parseJSONField(question.options) || [];
      question.tags = parseJSONField(question.tags) || [];
      return res.json({ success: true, question });
    }

    throw new AppError('Question not found', 404);
  } catch (err) { next(err); }
};

// ── Create question ────────────────────────────────────────
export const createQuestion = async (req, res, next) => {
  try {
    const { title, description, constraints, input_format, output_format,
            sample_input, sample_output, explanation, difficulty, tags,
            time_limit_ms, memory_limit_mb, starter_code, hidden_test_cases,
            type, options, correct_answer } = req.body;

    if (type === 'coding' && (!title || !description)) {
      throw new AppError('Title and description required');
    }
    if (type === 'mcq' && !title) {
      throw new AppError('Title is required');
    }
    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
    const questionId = uuidv4();

    if (type === 'mcq') {
      await query(
        `INSERT INTO mcq_questions (id, title, slug, description, options, correct_answer, difficulty, tags, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [questionId, title, slug, description, JSON.stringify(options || []), correct_answer || '0', difficulty || 'medium', JSON.stringify(tags || []), req.user.id]
      );
      const { rows: [question] } = await query('SELECT * FROM mcq_questions WHERE id = $1', [questionId]);
      res.status(201).json({ success: true, question: { ...question, type: 'mcq', options: parseJSONField(question.options) || [] } });
    } else {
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
      res.status(201).json({ success: true, question: { ...question, type: 'coding' } });
    }
  } catch (err) { next(err); }
};

// ── Update question ────────────────────────────────────────
export const updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const immutableFields = ['id', 'created_by', 'created_at', 'updated_at', 'slug', 'is_active', 'type'];
    const keys   = Object.keys(fields).filter(k => !immutableFields.includes(k));
    if (keys.length === 0) throw new AppError('No fields to update');

    let table = 'questions';
    let type = 'coding';
    const checkCoding = await query('SELECT id FROM questions WHERE id = $1', [id]);
    if (checkCoding.rows.length === 0) {
      const checkMcq = await query('SELECT id FROM mcq_questions WHERE id = $1', [id]);
      if (checkMcq.rows.length === 0) throw new AppError('Question not found', 404);
      table = 'mcq_questions';
      type = 'mcq';
    }

    const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const values    = keys.map(k => typeof fields[k] === 'object' ? JSON.stringify(fields[k]) : fields[k]);

    await query(
      `UPDATE ${table} SET ${setClause}, updated_at = NOW() WHERE id = $${values.length + 1}`,
      [...values, id]
    );

    const { rows: [question] } = await query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    res.json({ success: true, question: { ...question, type } });
  } catch (err) { next(err); }
};

// ── Delete question ────────────────────────────────────────
export const deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check coding questions table
    const checkCoding = await query('SELECT id FROM questions WHERE id = $1', [id]);
    if (checkCoding.rows.length > 0) {
      await query('UPDATE questions SET is_active = FALSE, updated_at = NOW() WHERE id = $1', [id]);
      return res.json({ success: true, message: 'Question deleted' });
    }

    // Check MCQ questions table
    const checkMcq = await query('SELECT id FROM mcq_questions WHERE id = $1', [id]);
    if (checkMcq.rows.length > 0) {
      await query('UPDATE mcq_questions SET is_active = FALSE, updated_at = NOW() WHERE id = $1', [id]);
      return res.json({ success: true, message: 'Question deleted' });
    }

    throw new AppError('Question not found', 404);
  } catch (err) { next(err); }
};
