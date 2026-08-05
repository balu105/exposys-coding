import mysql from 'mysql2/promise';
import pg from 'pg';

const getEnv = (value, fallback) => typeof value === 'string' ? value.trim() : fallback;

const isPostgres = process.env.DATABASE_URL && 
  (process.env.DATABASE_URL.startsWith('postgres://') || process.env.DATABASE_URL.startsWith('postgresql://'));

let pgPool = null;
let mysqlPool = null;

if (isPostgres) {
  pgPool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Required for serverless Neon connections
  });
  console.log('🔌 Cloud Database: Neon PostgreSQL configuration loaded');
} else {
  const dbHost = getEnv(process.env.DB_HOST, '127.0.0.1') === 'localhost'
    ? '127.0.0.1'
    : getEnv(process.env.DB_HOST, '127.0.0.1');

  mysqlPool = mysql.createPool({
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
  console.log('🔌 Local Database: MySQL pool configuration loaded');
}

const translateMySQLToPostgres = (sql) => {
  let res = sql;
  
  // Translate MySQL '?' placeholders to PostgreSQL '$1, $2, ...' placeholders
  let paramIndex = 1;
  res = res.replace(/\?/g, () => `$${paramIndex++}`);
  
  // Remove backticks
  res = res.replace(/`/g, '"');
  
  // Translate MySQL boolean integer literals (0/1) to PostgreSQL true/false
  res = res.replace(/\b(is_[a-zA-Z0-9_]+|flagged_[a-zA-Z0-9_]+|archived|proctoring_enabled)\s*=\s*(0|1)\b/gi, (match, column, val) => {
    return `${column} = ${val === '1' ? 'true' : 'false'}`;
  });
  
  // Translate DATE_FORMAT(..., '%a') to TO_CHAR(..., 'Dy')
  res = res.replace(/DATE_FORMAT\(([^,]+),\s*'%a'\)/gi, "TO_CHAR($1, 'Dy')");
  
  // Balanced parser to translate SUM(boolean_expression) to SUM(CASE WHEN boolean_expression THEN 1 ELSE 0 END)
  let sumIdx = res.indexOf('SUM(');
  while (sumIdx !== -1) {
    let openCount = 1;
    let endIdx = -1;
    for (let i = sumIdx + 4; i < res.length; i++) {
      if (res[i] === '(') openCount++;
      else if (res[i] === ')') openCount--;
      
      if (openCount === 0) {
        endIdx = i;
        break;
      }
    }
    
    if (endIdx !== -1) {
      const expr = res.substring(sumIdx + 4, endIdx);
      if (expr.includes('=') || expr.includes('>') || expr.includes('<') || expr.includes('IN') || expr.includes('CASE')) {
        const replacement = `SUM(CASE WHEN ${expr} THEN 1 ELSE 0 END)`;
        res = res.substring(0, sumIdx) + replacement + res.substring(endIdx + 1);
        sumIdx = res.indexOf('SUM(', sumIdx + replacement.length);
      } else {
        sumIdx = res.indexOf('SUM(', sumIdx + 4);
      }
    } else {
      break;
    }
  }
  
  // Replace standard date interval query
  res = res.replace(/DATE_SUB\(NOW\(\),\s*INTERVAL\s*(\d+)\s*DAY\)/gi, "NOW() - INTERVAL '$1 days'");
  
  // Translate INSERT IGNORE INTO to INSERT INTO ... ON CONFLICT DO NOTHING
  res = res.replace(/INSERT IGNORE INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/gi, "INSERT INTO $1 ($2) VALUES ($3) ON CONFLICT DO NOTHING");
  
  // Translate duplicate key upsert clauses to Postgres conflict clauses
  if (res.includes('ON DUPLICATE KEY UPDATE')) {
    if (res.includes('leaderboard')) {
      res = res.replace(/ON DUPLICATE KEY UPDATE[\s\S]+/i, `
        ON CONFLICT (test_id, user_id) DO UPDATE SET
          score = EXCLUDED.score,
          problems_solved = EXCLUDED.problems_solved,
          last_submission = EXCLUDED.last_submission
      `);
    } else if (res.includes('mcq_submissions')) {
      res = res.replace(/ON DUPLICATE KEY UPDATE[\s\S]+/i, `
        ON CONFLICT (user_id, test_id, question_id) DO UPDATE SET
          selected_option = EXCLUDED.selected_option,
          is_correct = EXCLUDED.is_correct
      `);
    } else if (res.includes('suspicious_activities')) {
      res = res.replace(/ON DUPLICATE KEY UPDATE[\s\S]+/i, (match) => {
        let sub = match.replace(/ON DUPLICATE KEY UPDATE/i, 'ON CONFLICT (user_id, test_id) DO UPDATE SET');
        sub = sub.replace(/suspicion_score/g, 'suspicious_activities.suspicion_score');
        sub = sub.replace('suspicious_activities.suspicion_score =', 'suspicion_score =');
        return sub;
      });
    } else {
      // General conversion fallback
      res = res.replace(/ON DUPLICATE KEY UPDATE/i, 'ON CONFLICT (id) DO UPDATE SET');
      res = res.replace(/VALUES\((\w+)\)/gi, 'EXCLUDED.$1');
    }
  }
  
  return res;
};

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
 * Support MySQL (? placeholders) and PostgreSQL ($1, $2 placeholders).
 * Returns { rows } to match pg interface.
 */
export const query = async (text, params = []) => {
  if (isPostgres) {
    const translatedSql = translateMySQLToPostgres(text);
    const res = await pgPool.query(translatedSql, params);
    return res;
  } else {
    const { sql, params: expandedParams } = expandPlaceholders(text, params);
    const [rows] = await mysqlPool.query(sql, expandedParams);
    const normalizedRows = Array.isArray(rows) ? rows : [rows];
    normalizedRows.rows = normalizedRows;
    return normalizedRows;
  }
};

/**
 * Get a raw connection for transactions.
 */
export const getClient = async () => {
  if (isPostgres) {
    const conn = await pgPool.connect();
    return {
      query: async (text, params = []) => {
        const translatedSql = translateMySQLToPostgres(text);
        const res = await conn.query(translatedSql, params);
        return res;
      },
      release: () => conn.release(),
      beginTransaction: () => conn.query('BEGIN'),
      commit: () => conn.query('COMMIT'),
      rollback: () => conn.query('ROLLBACK'),
    };
  } else {
    const conn = await mysqlPool.getConnection();
    return {
      query: async (text, params = []) => {
        const { sql, params: expandedParams } = expandPlaceholders(text, params);
        const [rows] = await conn.query(sql, expandedParams);
        const normalizedRows = Array.isArray(rows) ? rows : [rows];
        normalizedRows.rows = normalizedRows;
        return normalizedRows;
      },
      release: () => conn.release(),
      beginTransaction: () => conn.beginTransaction(),
      commit: () => conn.commit(),
      rollback: () => conn.rollback(),
    };
  }
};

export const testPool = async () => {
  if (isPostgres) {
    const res = await pgPool.query('SELECT NOW()');
    console.log('✅ Neon PostgreSQL cloud database connected successfully:', res.rows[0]);
  } else {
    const conn = await mysqlPool.getConnection();
    conn.release();
    console.log('✅ MySQL local database connected successfully');
  }
};

export default isPostgres ? pgPool : mysqlPool;
