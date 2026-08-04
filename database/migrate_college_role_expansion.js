import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env variables
dotenv.config({ path: path.join(__dirname, '../server/.env') });

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'balu123@',
    database: process.env.DB_NAME || 'exposys_securecode',
    multipleStatements: true
  });

  try {
    console.log('Starting College TPO Workspace Role Expansion migrations...');
    const sqlFilePath = path.join(__dirname, 'migrations/04_college_role_expansion.sql');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

    await connection.query(sqlContent);
    console.log('✓ College Workspace Tables initialized successfully.');
  } catch (err) {
    console.error('❌ College migration failed:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

main();
