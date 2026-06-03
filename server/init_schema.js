import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

// Safety: require explicit confirmation before modifying the database schema.
// Set environment variable `ALLOW_DB_INIT=true` or pass `--force` to allow running this script.
if (process.env.ALLOW_DB_INIT !== 'true' && !process.argv.includes('--force')) {
  console.error('Aborting: Schema initialization disabled by default. Set ALLOW_DB_INIT=true or use --force to proceed.');
  process.exit(1);
}

const run = async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'balu123@',
    database: 'exposys_securecode',
    multipleStatements: true, // Allow multiple SQL statements
  });

  const schemaPath = path.join(process.cwd(), '..', 'database', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  // Remove the USE statement since we're connecting directly to the database
  // Also escape reserved identifier `rank` to avoid parse errors on some MySQL versions
  let cleanedSql = sql.replace(/USE exposys_securecode;/i, '');
  cleanedSql = cleanedSql.replace(/\n\s+rank\s+/gi, "\n    `rank` ");
  cleanedSql = cleanedSql.trim();

  // Execute statements one-by-one so we can ignore benign duplicate-key errors
  const statements = cleanedSql
    .split(/;\s*\n/)
    .map(s => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    try {
      await conn.query(stmt);
    } catch (err) {
      // Ignore duplicate index / key errors which occur if schema was partially applied
      if (err && (err.code === 'ER_DUP_KEYNAME' || err.errno === 1061 || /Duplicate key name/i.test(err.message) || /duplicate key/i.test(err.message))) {
        console.warn('Ignored duplicate key error while applying schema statement');
        continue;
      }
      throw err;
    }
  }

  console.log('Schema initialized successfully (idempotent)');
  await conn.end();
};

run().catch((error) => {
  console.error('Error initializing schema:', error);
  process.exit(1);
});
