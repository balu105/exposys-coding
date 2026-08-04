import express from 'express';
import multer  from 'multer';
import path    from 'path';
import { register, login, adminLogin, refresh, logout, forgotPassword, resetPassword, verifyEmail } from '../../modules/auth/authController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { authLimiter } from '../../middlewares/rateLimiter.js';

const router  = express.Router();
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (_, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/register',       authLimiter, upload.single('resume'), register);
router.post('/login',          authLimiter, login);
router.post('/admin/login',    authLimiter, adminLogin);
router.post('/refresh',        refresh);
router.post('/logout',         logout);
router.post('/forgot-password',authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.get ('/verify-email/:token', verifyEmail);

router.get('/validate', authenticate, (req, res) => res.json({ success: true, user: req.user }));
router.get('/admin/validate', authorize(['admin', 'super_admin', 'recruiter']), (req, res) => res.json({ success: true, user: req.user }));

export default router;
