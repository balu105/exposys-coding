import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';

const run = async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'balu123@',
    database: 'exposys_securecode',
  });

  const id = 'test-user-id';
  const full_name = 'Test User';
  const email = 'test@example.com';
  const password = 'password123';
  const password_hash = await bcrypt.hash(password, 12);

  await conn.query(
    `INSERT INTO users (id, full_name, email, password_hash, is_verified)
     VALUES (?, ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash), is_verified = 1`,
    [id, full_name, email, password_hash]
  );

  console.log('Test user created/updated: test@example.com / password123');
  await conn.end();
};

run().catch((error) => {
  console.error('Error creating test user:', error);
  process.exit(1);
});
