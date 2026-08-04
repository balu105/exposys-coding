import mysql from 'mysql2/promise';

async function main() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'balu123@',
    database: 'exposys_securecode'
  });

  try {
    console.log('Starting separate tables migration...');

    // 1. Create mcq_questions table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS mcq_questions (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        options JSON NOT NULL,
        correct_answer VARCHAR(50) NOT NULL,
        difficulty VARCHAR(20) DEFAULT 'medium',
        tags JSON,
        is_active TINYINT(1) DEFAULT 1,
        created_by VARCHAR(36),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Created mcq_questions table.');

    // 2. Create test_mcq_questions table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS test_mcq_questions (
        id VARCHAR(36) PRIMARY KEY,
        test_id VARCHAR(36) NOT NULL,
        mcq_question_id VARCHAR(36) NOT NULL,
        question_order INT,
        marks INT DEFAULT 10
      )
    `);
    console.log('Created test_mcq_questions table.');

    // 3. Migrate existing MCQ questions to mcq_questions table
    const [existingMcqs] = await connection.query("SELECT * FROM questions WHERE type = 'mcq'");
    console.log(`Found ${existingMcqs.length} existing MCQ questions to migrate.`);

    for (const q of existingMcqs) {
      try {
        await connection.query(
          `INSERT INTO mcq_questions (id, title, slug, description, options, correct_answer, difficulty, tags, is_active, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            q.id,
            q.title,
            q.slug,
            q.description,
            q.options,
            q.correct_answer,
            q.difficulty,
            q.tags,
            q.is_active,
            q.created_by,
            q.created_at,
            q.updated_at
          ]
        );
        console.log(`Migrated MCQ question: ${q.title}`);
      } catch (err) {
        console.warn(`Failed or already migrated question ${q.title}:`, err.message);
      }
    }

    // 4. Delete migrated MCQs from questions table
    await connection.query("DELETE FROM questions WHERE type = 'mcq'");
    console.log('Cleaned up questions table.');

    // 5. Alter questions table to drop MCQ-specific columns
    const [cols] = await connection.query("SHOW COLUMNS FROM questions LIKE 'type'");
    if (cols.length > 0) {
      await connection.query("ALTER TABLE questions DROP COLUMN type");
      await connection.query("ALTER TABLE questions DROP COLUMN options");
      await connection.query("ALTER TABLE questions DROP COLUMN correct_answer");
      console.log('Removed type, options, and correct_answer columns from questions table.');
    }

    console.log('Migration completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await connection.end();
  }
}

main();
