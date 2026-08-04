import express from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/auth.js';
import { logEvent, getScore, getActivities, terminateTest } from '../../modules/proctoring/proctorController.js';

const router = express.Router();
router.post('/log',                       authenticate,      logEvent);
router.get ('/score/:userId/:testId',     authorize('admin'), getScore);
router.get ('/activities',                authorize('admin'), getActivities);
router.post('/terminate',                 authorize('admin'), terminateTest);
export default router;
