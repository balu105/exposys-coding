import { Router } from 'express';
import { getCompilerStatus, runCloudCode } from '../controllers/compilerController.js';

const router = Router();

router.post(['/run', '/'], runCloudCode);
router.options(['/run', '/'], (_, res) => res.sendStatus(204));
router.get('/health', getCompilerStatus);

export default router;
