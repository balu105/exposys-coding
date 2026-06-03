import express from 'express';
import { authorize } from '../middlewares/auth.js';
import { getDashboardStats, exportReport, getLeaderboard, getPerformance } from '../controllers/analyticsController.js';

const router = express.Router();
router.use(authorize('admin'));
router.get('/dashboard',              getDashboardStats);
router.get('/performance',            getPerformance);
router.get('/export/:testId',         exportReport);
router.get('/leaderboard/:testId',    getLeaderboard);
export default router;
