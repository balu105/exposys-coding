import express from 'express';
import { authorize } from '../../middlewares/auth.js';
import {
  createJob, getJobs, getJobById, updateJob, deleteJob,
  applyJob, getJobApplications, updateApplicationStatus
} from '../../modules/jobs/jobsController.js';

const router = express.Router();

// Publicly browse active jobs for candidates and staff
router.get('/', authorize(['admin', 'super_admin', 'recruiter', 'student']), getJobs);
router.get('/:id', authorize(['admin', 'super_admin', 'recruiter', 'student']), getJobById);

// Candidate actions
router.post('/:id/apply', authorize(['student']), applyJob);

// Administrative/Recruiter actions
router.post('/', authorize(['admin', 'super_admin', 'recruiter']), createJob);
router.put('/:id', authorize(['admin', 'super_admin', 'recruiter']), updateJob);
router.delete('/:id', authorize(['admin', 'super_admin', 'recruiter']), deleteJob);
router.get('/:id/applications', authorize(['admin', 'super_admin', 'recruiter']), getJobApplications);
router.put('/applications/:appId', authorize(['admin', 'super_admin', 'recruiter']), updateApplicationStatus);

export default router;
