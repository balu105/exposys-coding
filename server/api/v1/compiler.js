import { Router } from 'express';
import { getCompilerStatus, runCloudCode } from '../../modules/compiler/compilerController.js';
import { authenticate } from '../../middlewares/auth.js';

const router = Router();

router.post(['/run', '/'], authenticate, runCloudCode);
router.options(['/run', '/'], (_, res) => res.sendStatus(204));
router.get('/health', getCompilerStatus);

export default router;
