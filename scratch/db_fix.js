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
    await connection.query(
      `UPDATE tests SET start_time = NULL, end_time = '2030-01-01 00:00:00' WHERE id = '0d973ffa-620d-4cba-b809-233a159fe553'`
    );
    console.log('✓ Successfully updated test window end_time to 2030.');
  } catch (err) {
    console.error(err);
  } finally {
    await connection.end();
  }
}

run();
