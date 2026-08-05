import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { query } from '../../config/db.js';
import {
  generateAccessToken, generateRefreshToken,
  verifyRefreshToken, setRefreshCookie, clearRefreshCookie,
} from '../../security/tokenService.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../../services/emailService.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const SALT_ROUNDS = 12;

// ── Candidate Register ─────────────────────────────────────
export const register = async (req, res, next) => {
  try {
    const { full_name, email, phone, password, college_name, tenant_id } = req.body;
    if (!full_name || !email || !password)
      throw new AppError('Name, email, and password are required');

    const exists = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.rows[0]) throw new AppError('Email already registered', 409);

    const id                 = uuidv4();
    const password_hash      = await bcrypt.hash(password, SALT_ROUNDS);
    const verification_token = crypto.randomBytes(32).toString('hex');
    const resume_url         = req.file ? `/uploads/${req.file.filename}` : null;
    const targetTenantId     = tenant_id || '00000000-0000-0000-0000-000000000000';

    await query(
      `INSERT INTO users (id, full_name, email, phone, password_hash, college_name, resume_url, verification_token, tenant_id, role)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, full_name, email, phone || null, password_hash, college_name || null, resume_url, verification_token, targetTenantId, 'student']
    );

    sendVerificationEmail(email, full_name, verification_token).catch(err => {
      console.error("Verification email sending failed:", err.message);
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please verify your email.',
      user: { id, full_name, email, tenant_id: targetTenantId },
    });
  } catch (err) { next(err); }
};

// ── Candidate Login ────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Email and password required');

    const { rows } = await query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows[0]) throw new AppError('Invalid credentials', 401);

    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) throw new AppError('Invalid credentials', 401);

    const user = rows[0];

    // Invalidate existing sessions for this user
    await query('UPDATE sessions SET is_active = 0 WHERE user_id = ? AND is_active = 1', [user.id]);

    // Create new session
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await query(
      'INSERT INTO sessions (user_id, session_token, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)',
      [user.id, sessionToken, req.ip, req.get('User-Agent'), expiresAt]
    );

    const payload = { id: user.id, email: user.email, role: user.role || 'student', tenant_id: user.tenant_id, sessionToken };
    const accessToken  = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await query('UPDATE users SET refresh_token = ?, is_verified = 1, updated_at = NOW() WHERE id = ?', [refreshToken, user.id]);
    setRefreshCookie(res, refreshToken);

    res.json({
      success: true,
      token: accessToken,
      user: { id: user.id, full_name: user.full_name, email: user.email, college_name: user.college_name, role: user.role || 'student', tenant_id: user.tenant_id },
    });
  } catch (err) { next(err); }
};

// ── Admin Login ────────────────────────────────────────────
export const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Email and password required');

    const { rows } = await query('SELECT * FROM admins WHERE email = ?', [email]);
    if (!rows[0]) throw new AppError('Invalid admin credentials', 401);

    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) throw new AppError('Invalid admin credentials', 401);

    const admin = rows[0];

    // Invalidate existing sessions for this admin
    await query('UPDATE sessions SET is_active = 0 WHERE admin_id = ? AND is_active = 1', [admin.id]);

    // Create new session
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1005); // 7 days
    await query(
      'INSERT INTO sessions (admin_id, session_token, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)',
      [admin.id, sessionToken, req.ip, req.get('User-Agent'), expiresAt]
    );

    const payload = { id: admin.id, email: admin.email, role: 'admin', tenant_id: admin.tenant_id, sessionToken };
    const accessToken  = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await query('UPDATE admins SET refresh_token = ?, last_login = NOW() WHERE id = ?', [refreshToken, admin.id]);
    setRefreshCookie(res, refreshToken);

    res.json({
      success: true,
      token: accessToken,
      user: { id: admin.id, full_name: admin.full_name, email: admin.email, role: 'admin', tenant_id: admin.tenant_id, tenant_type: null },
    });
  } catch (err) { next(err); }
};

// ── Refresh Token ──────────────────────────────────────────
export const refresh = async (req, res, next) => {
  try {
    const token = req.cookies.edx_refresh;
    if (!token) throw new AppError('No refresh token', 401);

    const decoded = verifyRefreshToken(token);
    const isAdminRole = ['admin', 'super_admin', 'recruiter'].includes(decoded.role);
    const table   = isAdminRole ? 'admins' : 'users';
    const { rows } = await query(`SELECT * FROM ${table} WHERE id = ? AND refresh_token = ?`, [decoded.id, token]);
    if (!rows[0]) throw new AppError('Invalid refresh token', 401);

    // Check if session is still active
    if (decoded.sessionToken) {
      const sessionCheck = await query('SELECT id FROM sessions WHERE session_token = ? AND is_active = 1 AND expires_at > NOW()', [decoded.sessionToken]);
      if (!sessionCheck.rows[0]) throw new AppError('Session expired', 401);
    }

    const payload    = { id: decoded.id, email: decoded.email, role: isAdminRole ? 'admin' : decoded.role, tenant_id: decoded.tenant_id, sessionToken: decoded.sessionToken };
    const newAccess  = generateAccessToken(payload);
    const newRefresh = generateRefreshToken(payload);

    await query(`UPDATE ${table} SET refresh_token = ? WHERE id = ?`, [newRefresh, decoded.id]);
    setRefreshCookie(res, newRefresh);

    let user = null;
    if (isAdminRole) {
      const adminResult = await query('SELECT id, full_name, email, role, tenant_id FROM admins WHERE id = ?', [decoded.id]);
      user = adminResult.rows[0] || null;
      if (user) {
        user.role = 'admin';
        user.tenant_type = null;
      }
    } else {
      const userResult = await query('SELECT id, full_name, email, college_name, role, tenant_id FROM users WHERE id = ?', [decoded.id]);
      user = userResult.rows[0] || null;
    }

    res.json({ success: true, token: newAccess, user });
  } catch (err) { next(err); }
};

// ── Logout ─────────────────────────────────────────────────
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies.edx_refresh;
    if (token) {
      try {
        const d = verifyRefreshToken(token);
        const table = ['admin', 'super_admin', 'recruiter'].includes(d.role) ? 'admins' : 'users';
        await query(`UPDATE ${table} SET refresh_token = NULL WHERE id = ?`, [d.id]);

        // Invalidate session
        if (d.sessionToken) {
          await query('UPDATE sessions SET is_active = 0 WHERE session_token = ?', [d.sessionToken]);
        }
      } catch {}
    }
    clearRefreshCookie(res);
    res.json({ success: true, message: 'Logged out' });
  } catch (err) { next(err); }
};

// ── Forgot Password ────────────────────────────────────────
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) throw new AppError('Email required');

    const { rows } = await query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows[0]) {
      const token   = crypto.randomBytes(32).toString('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await query(
        'UPDATE users SET reset_password_token = ?, reset_password_expires = ? WHERE id = ?',
        [token, expires, rows[0].id]
      );
      sendPasswordResetEmail(email, rows[0].full_name, token).catch(err => {
        console.error("Password reset email sending failed:", err.message);
      });
    }
    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (err) { next(err); }
};

// ── Reset Password ─────────────────────────────────────────
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) throw new AppError('Token and password required');
    if (password.length < 8) throw new AppError('Password must be at least 8 characters');

    const { rows } = await query(
      'SELECT * FROM users WHERE reset_password_token = ? AND reset_password_expires > NOW()',
      [token]
    );
    if (!rows[0]) throw new AppError('Invalid or expired reset token', 400);

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    await query(
      'UPDATE users SET password_hash = ?, reset_password_token = NULL, reset_password_expires = NULL WHERE id = ?',
      [password_hash, rows[0].id]
    );

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) { next(err); }
};

// ── Verify Email ───────────────────────────────────────────
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { rows } = await query('SELECT id FROM users WHERE verification_token = ?', [token]);
    if (!rows[0]) throw new AppError('Invalid verification token', 400);

    await query('UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?', [rows[0].id]);
    res.json({ success: true, message: 'Email verified successfully' });
  } catch (err) { next(err); }
};
