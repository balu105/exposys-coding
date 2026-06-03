import express from 'express';
import { authenticate } from '../middlewares/auth.js';
import { analyzeCode, generateHint, explainSolution, detectBugs } from '../controllers/aiController.js';

const router = express.Router();
router.use(authenticate);
router.post('/analyze', analyzeCode);
router.post('/hint', generateHint);
router.post('/explain', explainSolution);
router.post('/detect', detectBugs);

export default router;
