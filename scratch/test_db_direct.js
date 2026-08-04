import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: 'server/.env' });

async function test() {
  console.log('Testing DB connection with:');
  console.log('Host:', process.env.DB_HOST);
  console.log('Port:', process.env.DB_PORT);
  console.log('Database:', process.env.DB_NAME);
  console.log('User:', process.env.DB_USER);
  console.log('Password: ', process.env.DB_PASSWORD);

  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      database: process.env.DB_NAME || 'exposys_securecode',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
    });
    console.log('Successfully connected!');
    const [rows] = await conn.query('SELECT id, full_name, email, role, password_hash FROM admins');
    console.log('Admins in DB:', rows);
    await conn.end();
  } catch (err) {
    console.error('Connection failed:', err);
  }
}

test();
