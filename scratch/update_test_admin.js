import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: 'server/.env' });

async function run() {
  const hash = await bcrypt.hash('balu123@', 12);
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'balu123@',
    database: process.env.DB_NAME || 'exposys_securecode'
  });
  
  await connection.query(
    "UPDATE admins SET password_hash = ?, role = 'super_admin' WHERE email = 'admin@exposysdatalabs.com'",
    [hash]
  );
  console.log('✓ Admin password updated to balu123@ and role set to super_admin');
  await connection.end();
}
run();
