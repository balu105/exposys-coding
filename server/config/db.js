import mysql from 'mysql2/promise';

const getEnv = (value, fallback) => typeof value === 'string' ? value.trim() : fallback;
const dbHost = getEnv(process.env.DB_HOST, '127.0.0.1') === 'localhost'
  ? '127.0.0.1'
  : getEnv(process.env.DB_HOST, '127.0.0.1');
const pool = mysql.createPool({
  host:               dbHost,
  port:               parseInt(getEnv(process.env.DB_PORT, '3306'), 10) || 3306,
  database:           getEnv(process.env.DB_NAME, 'exposys_securecode'),
  user:               getEnv(process.env.DB_USER, 'root'),
  password:           getEnv(process.env.DB_PASSWORD, ''),
  waitForConnections: true,
  connectionLimit:    20,
  queueLimit:         0,
  timezone:           '+00:00',
  dateStrings:        false,
  // Parse JSON columns automatically
  typeCast: (field, next) => {
    if (field.type === mysql.Types.JSON) {
      const val = field.string();
      try { return JSON.parse(val); } catch { return val; }
    }
    if (field.type === mysql.Types.VAR_STRING || field.type === mysql.Types.STRING || field.type === mysql.Types.BLOB) {
      const val = field.string();
      if (typeof val !== 'string') return val;
      const trimmed = val.trim();
      if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
        try { return JSON.parse(trimmed); } catch { return val; }
      }
      return val;
    }
    return next();
  },
});

const expandPlaceholders = (text, params = []) => {
  if (!text.includes('$')) {
    return { sql: text, params };
  }

  const values = [];
  const sql = text.replace(/\$(\d+)/g, (_, index) => {
    const paramIndex = parseInt(index, 10) - 1;
    values.push(params[paramIndex]);
    return '?';
  });
  return { sql, params: values };
};

/**
 * Execute a query.
 * Converts PostgreSQL-style $1,$2 placeholders → MySQL ? placeholders.
 * Repeats parameters for placeholders that are reused in the SQL.
 * Returns { rows } to match the pg interface used across all controllers.
 */
export const query = async (text, params = []) => {
  const { sql, params: expandedParams } = expandPlaceholders(text, params);
  const [rows] = await pool.query(sql, expandedParams);
  const normalizedRows = Array.isArray(rows) ? rows : [rows];
  // Backward-compatible shape:
  // - array access: result[0], result.length
  // - pg-like access: result.rows
  normalizedRows.rows = normalizedRows;
  return normalizedRows;
};

/**
 * Get a raw connection for transactions (BEGIN / COMMIT / ROLLBACK).
 * Returns a connection with a .query() method that also auto-converts placeholders.
 */
export const getClient = async () => {
  const conn = await pool.getConnection();

  return {
    query: async (text, params = []) => {
      const { sql, params: expandedParams } = expandPlaceholders(text, params);
      const [rows] = await conn.query(sql, expandedParams);
      const normalizedRows = Array.isArray(rows) ? rows : [rows];
      normalizedRows.rows = normalizedRows;
      return normalizedRows;
    },
    release: () => conn.release(),
    // Expose raw execute for transactions
    execute: (sql, params) => conn.execute(sql, params),
    beginTransaction: () => conn.beginTransaction(),
    commit: () => conn.commit(),
    rollback: () => conn.rollback(),
  };
};

export const testPool = async () => {
  const conn = await pool.getConnection();
  conn.release();
  console.log('✅ MySQL connected');
};

export default pool;
