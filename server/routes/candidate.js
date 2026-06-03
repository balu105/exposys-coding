import express from 'express';
import { authenticate } from '../middlewares/auth.js';
import { getDashboard, getMyTests, getTestDetails, getResults, getResultByTest, getNotifications, markNotificationRead } from '../controllers/candidateController.js';

const router = express.Router();
router.use(authenticate);
router.get('/dashboard',              getDashboard);
router.get('/tests',                  getMyTests);
router.get('/tests/:id',              getTestDetails);
router.get('/results',                getResults);
router.get('/results/:id',            getResultByTest);
router.get('/notifications',          getNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
export default router;
