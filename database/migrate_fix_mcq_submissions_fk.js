import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: 'server/.env' });

const getEnv = (value, fallback) => typeof value === 'string' ? value.trim() : fallback;
const dbHost = getEnv(process.env.DB_HOST, '127.0.0.1') === 'localhost' ? '127.0.0.1' : getEnv(process.env.DB_HOST, '127.0.0.1');

async function main() {
  const connection = await mysql.createConnection({
    host:     dbHost,
    port:     parseInt(getEnv(process.env.DB_PORT, '3306'), 10) || 3306,
    database: getEnv(process.env.DB_NAME, 'exposys_securecode'),
    user:     getEnv(process.env.DB_USER, 'root'),
    password: getEnv(process.env.DB_PASSWORD, ''),
  });

  try {
    console.log('🔄 Checking and fixing mcq_submissions foreign key constraint...');

    // 1. Get existing foreign key names for mcq_submissions
    const [fkRows] = await connection.query(`
      SELECT CONSTRAINT_NAME 
      FROM information_schema.KEY_COLUMN_USAGE 
      WHERE TABLE_SCHEMA = ? 
        AND TABLE_NAME = 'mcq_submissions' 
        AND COLUMN_NAME = 'question_id' 
        AND REFERENCED_TABLE_NAME = 'questions'
    `, [getEnv(process.env.DB_NAME, 'exposys_securecode')]);

    if (fkRows.length > 0) {
      for (const row of fkRows) {
        const constraintName = row.CONSTRAINT_NAME;
        console.log(`❌ Found incorrect foreign key constraint [${constraintName}] referencing questions table. Dropping it...`);
        await connection.query(`ALTER TABLE mcq_submissions DROP FOREIGN KEY ${constraintName}`);
        console.log(`✅ Dropped foreign key [${constraintName}].`);
      }
    } else {
      console.log('ℹ️ No foreign key constraint referencing questions table found.');
    }

    // 2. Check if foreign key to mcq_questions already exists
    const [correctFkRows] = await connection.query(`
      SELECT CONSTRAINT_NAME 
      FROM information_schema.KEY_COLUMN_USAGE 
      WHERE TABLE_SCHEMA = ? 
        AND TABLE_NAME = 'mcq_submissions' 
        AND COLUMN_NAME = 'question_id' 
        AND REFERENCED_TABLE_NAME = 'mcq_questions'
    `, [getEnv(process.env.DB_NAME, 'exposys_securecode')]);

    if (correctFkRows.length === 0) {
      console.log('➕ Adding correct foreign key constraint referencing mcq_questions...');
      await connection.query(`
        ALTER TABLE mcq_submissions 
        ADD CONSTRAINT fk_mcq_submissions_question_id 
        FOREIGN KEY (question_id) REFERENCES mcq_questions(id) ON DELETE CASCADE
      `);
      console.log('✅ Added foreign key constraint successfully.');
    } else {
      console.log('ℹ️ Correct foreign key constraint already exists.');
    }

    console.log('🎉 Foreign key fix completed successfully.');
  } catch (err) {
    console.error('❌ Failed to fix foreign key constraint:', err);
  } finally {
    await connection.end();
  }
}

main();
