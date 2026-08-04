import mysql from 'mysql2/promise';

async function main() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'balu123@',
    database: 'exposys_securecode'
  });

  try {
    console.log('🔄 Starting target MCQs migration...');

    const mcqsToMigrate = [
      {
        id: '36870a3d-c50e-4ffa-988f-725ae2cdeb6f',
        options: ["A programming language", "A coffee brand", "An operating system", "A web browser"],
        correct_answer: "0"
      },
      {
        id: '4648e389-b71e-4e27-896f-6ec2b9c7a257',
        options: ["[1, 2, 1, 2]", "[1, 2, 2]", "[2, 4]", "Error"],
        correct_answer: "0"
      }
    ];

    for (const item of mcqsToMigrate) {
      // 1. Fetch from questions
      const [rows] = await connection.query('SELECT * FROM questions WHERE id = ?', [item.id]);
      if (rows.length === 0) {
        console.log(`ℹ️ Question ${item.id} already moved or not found in questions.`);
        continue;
      }

      const q = rows[0];

      // 2. Insert into mcq_questions
      await connection.query(
        `INSERT INTO mcq_questions (id, title, slug, description, options, correct_answer, difficulty, tags, is_active, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title = VALUES(title), options = VALUES(options), correct_answer = VALUES(correct_answer)`,
        [
          q.id,
          q.title,
          q.slug,
          q.description,
          JSON.stringify(item.options),
          item.correct_answer,
          q.difficulty,
          JSON.stringify(q.tags || []),
          q.is_active,
          q.created_by,
          q.created_at,
          q.updated_at
        ]
      );
      console.log(`✅ Migrated to mcq_questions: "${q.title}"`);

      // 3. Migrate test mappings if any
      const [mappings] = await connection.query('SELECT * FROM test_questions WHERE question_id = ?', [q.id]);
      for (const m of mappings) {
        await connection.query(
          `INSERT INTO test_mcq_questions (id, test_id, mcq_question_id, question_order, marks)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE question_order = VALUES(question_order), marks = VALUES(marks)`,
          [m.id, m.test_id, q.id, m.question_order, m.marks]
        );
        await connection.query('DELETE FROM test_questions WHERE id = ?', [m.id]);
        console.log(`✅ Migrated test mapping for "${q.title}" in test ${m.test_id}`);
      }

      // 4. Delete from questions
      await connection.query('DELETE FROM questions WHERE id = ?', [q.id]);
      console.log(`✅ Deleted from questions table: "${q.title}"`);
    }

    console.log('🎉 Migration completed successfully!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
  } finally {
    await connection.end();
  }
}

main();
