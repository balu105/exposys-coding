import 'dotenv/config';
import { query } from './config/db.js';

const addSessionsTable = async () => {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id            CHAR(36)     NOT NULL DEFAULT (UUID()) PRIMARY KEY,
        user_id       CHAR(36),
        admin_id      CHAR(36),
        session_token VARCHAR(255) UNIQUE NOT NULL,
        ip_address    VARCHAR(45),
        user_agent    TEXT,
        is_active     TINYINT(1)   DEFAULT 1,
        created_at    DATETIME     DEFAULT CURRENT_TIMESTAMP,
        expires_at    DATETIME     NOT NULL,
        CHECK (user_id IS NOT NULL OR admin_id IS NOT NULL),
        FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
        FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
      )
    `);

    const createIndex = async (name, sql) => {
      try {
        await query(sql);
      } catch (err) {
        if (err.code === 'ER_DUP_KEYNAME' || err.errno === 1061) {
          // Ignore duplicate index
        } else {
          throw err;
        }
      }
    };

    await createIndex('idx_sessions_user', 'CREATE INDEX idx_sessions_user ON sessions(user_id)');
    await createIndex('idx_sessions_admin', 'CREATE INDEX idx_sessions_admin ON sessions(admin_id)');
    await createIndex('idx_sessions_token', 'CREATE INDEX idx_sessions_token ON sessions(session_token)');
    await createIndex('idx_sessions_active', 'CREATE INDEX idx_sessions_active ON sessions(is_active)');

    console.log('Sessions table added successfully');
  } catch (error) {
    console.error('Error adding sessions table:', error);
  }
};

addSessionsTable();