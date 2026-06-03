import mysql from 'mysql2/promise';

// Safety: require explicit confirmation before creating databases.
// Set environment variable `ALLOW_DB_INIT=true` or pass `--force` to allow running this script.
if (process.env.ALLOW_DB_INIT !== 'true' && !process.argv.includes('--force')) {
  console.error('Aborting: Database creation disabled by default. Set ALLOW_DB_INIT=true or use --force to proceed.');
  process.exit(1);
}

const run = async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'balu123@',
  });

  await conn.query(
    "CREATE DATABASE IF NOT EXISTS exposys_securecode CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
  );
  console.log('DB created or already exists');
  await conn.end();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
