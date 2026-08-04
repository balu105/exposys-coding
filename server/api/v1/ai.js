import express from 'express';
import multer from 'multer';
import { authenticate } from '../../middlewares/auth.js';
import { analyzeCode, generateHint, explainSolution, detectBugs, parseResume, matchCandidate } from '../../modules/ai/aiController.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authenticate);
router.post('/analyze', analyzeCode);
router.post('/hint', generateHint);
router.post('/explain', explainSolution);
router.post('/detect', detectBugs);
router.post('/parse-resume', upload.single('resume'), parseResume);
router.post('/match-candidate', matchCandidate);

export default router;
