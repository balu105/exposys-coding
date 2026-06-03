import express from 'express';
import multer from 'multer';
import { authenticate, authorize } from '../middlewares/auth.js';
import { getTests, getTest, getTestCandidates, createTest, updateTest, deleteTest, assignCandidates, assignCandidatesByCsv } from '../controllers/testController.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Candidate can GET test details (assignment check is inside controller)
router.get('/',    authorize('admin'), getTests);
router.get('/admin/:id', authorize('admin'), getTest);
router.get('/:id/candidates', authorize('admin'), getTestCandidates);
router.get('/:id', authenticate,      getTest);

// Admin CRUD
router.post('/',           authorize('admin'), createTest);
router.put('/:id',         authorize('admin'), updateTest);
router.delete('/:id',      authorize('admin'), deleteTest);
router.post('/:id/assign', authorize('admin'), assignCandidates);
router.post('/:id/assign-csv', authorize('admin'), upload.single('file'), assignCandidatesByCsv);

export default router;
