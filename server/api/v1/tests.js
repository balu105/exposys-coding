import express from 'express';
import multer from 'multer';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { getTests, getTest, getTestCandidates, createTest, updateTest, deleteTest, assignCandidates, assignCandidatesByCsv } from '../../modules/tests/testController.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Candidate can GET test details (assignment check is inside controller)
router.get('/',    authorize(['admin', 'super_admin', 'recruiter']), getTests);
router.get('/admin/:id', authorize(['admin', 'super_admin', 'recruiter']), getTest);
router.get('/:id/candidates', authorize(['admin', 'super_admin', 'recruiter']), getTestCandidates);
router.get('/:id', authenticate,      getTest);

// Admin CRUD
router.post('/',           authorize(['admin', 'super_admin', 'recruiter']), createTest);
router.put('/:id',         authorize(['admin', 'super_admin', 'recruiter']), updateTest);
router.delete('/:id',      authorize(['admin', 'super_admin', 'recruiter']), deleteTest);
router.post('/:id/assign', authorize(['admin', 'super_admin', 'recruiter']), assignCandidates);
router.post('/:id/assign-csv', authorize(['admin', 'super_admin', 'recruiter']), upload.single('file'), assignCandidatesByCsv);

export default router;
