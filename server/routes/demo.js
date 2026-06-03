import { Router } from 'express';
import { demoRun, demoSubmit } from '../controllers/demoController.js';

const router = Router();

// No auth required — demo/preview endpoints
router.post('/run',    demoRun);
router.post('/submit', demoSubmit);

export default router;
