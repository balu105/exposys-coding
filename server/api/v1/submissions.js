import express from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/auth.js';
import { runCodeLimiter } from '../../middlewares/rateLimiter.js';
import { runCode, submitCode, getHistory, getAllSubmissions } from '../../modules/submissions/submissionController.js';

const router = express.Router();
router.use(authenticate);
router.post('/run',              runCodeLimiter, runCode);
router.post('/submit',           submitCode);
router.get('/',                  authorize('admin'),   getAllSubmissions);
router.get('/:testId/:qId',      getHistory);
export default router;
