import express from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/auth.js';
import { getQuestions, getQuestion, createQuestion, updateQuestion, deleteQuestion } from '../../modules/questions/questionController.js';

const router = express.Router();

// Admin and candidate access may use separate query paths.
// In this app, the question bank endpoints are used by admins,
// so authenticate them with admin auth to avoid 401 for admin tokens.
router.get('/',    authorize('admin'), getQuestions);
router.get('/:id', authorize('admin'), getQuestion);

// Admin-only mutations
router.post('/',    authorize('admin'), createQuestion);
router.put('/:id',  authorize('admin'), updateQuestion);
router.delete('/:id', authorize('admin'), deleteQuestion);

export default router;
