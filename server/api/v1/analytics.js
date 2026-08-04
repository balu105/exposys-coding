import express from 'express';
import { authorize } from '../../middlewares/auth.js';
import { getDashboardStats, exportReport, getLeaderboard, getPerformance } from '../../modules/analytics/analyticsController.js';

const router = express.Router();
router.use(authorize(['admin', 'super_admin', 'recruiter']));
router.get('/dashboard',              getDashboardStats);
router.get('/performance',            getPerformance);
router.get('/export/:testId',         exportReport);
router.get('/leaderboard/:testId',    getLeaderboard);
export default router;
