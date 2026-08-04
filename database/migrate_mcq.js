import dotenv from 'dotenv';
dotenv.config({ path: 'server/.env' });
import mysql from 'mysql2/promise';

const getEnv = (value, fallback) => typeof value === 'string' ? value.trim() : fallback;
const dbHost = getEnv(process.env.DB_HOST, '127.0.0.1') === 'localhost' ? '127.0.0.1' : getEnv(process.env.DB_HOST, '127.0.0.1');

async function migrate() {
  const connection = await mysql.createConnection({
    host:     dbHost,
    port:     parseInt(getEnv(process.env.DB_PORT, '3306'), 10) || 3306,
    database: getEnv(process.env.DB_NAME, 'exposys_securecode'),
    user:     getEnv(process.env.DB_USER, 'root'),
    password: getEnv(process.env.DB_PASSWORD, ''),
  });

  const dbName = getEnv(process.env.DB_NAME, 'exposys_securecode');

  console.log('🔄 Starting database migrations...');

  const columnExists = async (table, col) => {
    const [rows] = await connection.query(
      `SELECT COLUMN_NAME FROM information_schema.columns 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [dbName, table, col]
    );
    return rows.length > 0;
  };

  const addColumn = async (table, col, definition) => {
    const exists = await columnExists(table, col);
    if (!exists) {
      console.log(`➕ Adding column [${col}] to table [${table}]...`);
      await connection.query(`ALTER TABLE ${table} ADD COLUMN ${col} ${definition}`);
    } else {
      console.log(`ℹ️ Column [${col}] already exists in table [${table}]`);
    }
  };

  // 1. Add questions columns
  await addColumn('questions', 'type', "VARCHAR(20) DEFAULT 'coding'");
  await addColumn('questions', 'options', "JSON DEFAULT NULL");
  await addColumn('questions', 'correct_answer', "VARCHAR(255) DEFAULT NULL");

  // 2. Add tests columns
  await addColumn('tests', 'mcq_duration_minutes', "INT DEFAULT 0");
  await addColumn('tests', 'coding_duration_minutes', "INT DEFAULT 0");

  // 3. Add test_assignments columns
  await addColumn('test_assignments', 'mcq_order', "JSON DEFAULT NULL");
  await addColumn('test_assignments', 'coding_order', "JSON DEFAULT NULL");
  await addColumn('test_assignments', 'current_section', "VARCHAR(20) DEFAULT 'mcq'");
  await addColumn('test_assignments', 'section_started_at', "DATETIME DEFAULT NULL");

  // 4. Create mcq_submissions table
  console.log('🔄 Checking table [mcq_submissions]...');
  await connection.query(`
    CREATE TABLE IF NOT EXISTS mcq_submissions (
      id             CHAR(36)     NOT NULL PRIMARY KEY,
      test_id        CHAR(36)     NOT NULL,
      user_id        CHAR(36)     NOT NULL,
      question_id    CHAR(36)     NOT NULL,
      selected_option INT          NOT NULL,
      is_correct     TINYINT(1)   DEFAULT 0,
      submitted_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_mcq_sub (test_id, user_id, question_id),
      FOREIGN KEY (test_id)     REFERENCES tests(id)     ON DELETE CASCADE,
      FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES mcq_questions(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ Table [mcq_submissions] checked/created.');

  console.log('🎉 Migrations successfully completed!');
  await connection.end();
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
