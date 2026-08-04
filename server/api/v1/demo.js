import { Router } from 'express';
import { demoRun, demoSubmit } from '../../modules/compiler/demoController.js';
import { authenticate } from '../../middlewares/auth.js';

const router = Router();

router.post('/run',    authenticate, demoRun);
router.post('/submit', authenticate, demoSubmit);

export default router;
