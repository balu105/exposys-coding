import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: 'server/.env' });

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'balu123@',
    database: process.env.DB_NAME || 'exposys_securecode'
  });

  try {
    const [tests] = await connection.query('SELECT id, title, is_published FROM tests');
    console.log('--- TESTS ---');
    console.log(tests);

    const [assignments] = await connection.query('SELECT * FROM test_assignments');
    console.log('--- TEST ASSIGNMENTS ---');
    console.log(assignments);

    const [users] = await connection.query('SELECT id, full_name, email FROM users');
    console.log('--- USERS ---');
    console.log(users);

  } catch (err) {
    console.error(err);
  } finally {
    await connection.end();
  }
}

run();
