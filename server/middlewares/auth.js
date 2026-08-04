import { verifyAccessToken } from '../security/tokenService.js';
import { query } from '../config/db.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer '))
      return res.status(401).json({ message: 'No token provided' });

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // Check session validity
    if (decoded.sessionToken) {
      const sessionCheck = await query('SELECT id FROM sessions WHERE session_token = ? AND user_id = ? AND is_active = 1 AND expires_at > NOW()', [decoded.sessionToken, decoded.id]);
      if (!sessionCheck.rows[0]) return res.status(401).json({ message: 'Session expired or invalid' });
    }

    // Fetch user to ensure still active
    const { rows } = await query('SELECT id, full_name, email, is_verified, tenant_id, role FROM users WHERE id = ?', [decoded.id]);
    if (!rows[0]) return res.status(401).json({ message: 'User not found' });
    if (!rows[0].is_verified) return res.status(401).json({ message: 'Email not verified. Please verify your email first.' });

    req.user = { ...rows[0], role: rows[0].role || 'student' };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(401).json({ message: 'Token expired', code: 'TOKEN_EXPIRED' });
    return res.status(401).json({ message: 'Invalid token' });
  }
};

export const authorize = (roles = []) => async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer '))
      return res.status(401).json({ message: 'No token provided' });

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    if (typeof roles === 'string') roles = [roles];
    if (roles.length > 0 && !roles.includes(decoded.role))
      return res.status(403).json({ message: 'Access denied' });

    // Fetch user/admin from DB
    let userData;
    if (decoded.role === 'admin' || decoded.role === 'super_admin' || decoded.role === 'recruiter') {
      const { rows } = await query('SELECT id, full_name, email, role, tenant_id FROM admins WHERE id = ?', [decoded.id]);
      userData = rows[0];
    } else {
      const { rows } = await query('SELECT id, full_name, email, is_verified, tenant_id, role FROM users WHERE id = ?', [decoded.id]);
      userData = rows[0];
    }

    if (!userData) return res.status(401).json({ message: 'User not found' });
    
    req.user = { ...userData, role: decoded.role, tenant_id: userData.tenant_id };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};
