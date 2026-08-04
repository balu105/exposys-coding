import { analyzeCode as analyzeService, generateAIHint, explainSolution as explainService, detectBugs as detectBugsService } from './aiCodeAnalysisService.js';
import { AppError } from '../../middlewares/errorHandler.js';
import axios from 'axios';

const validatePayload = (req, res, next) => {
  const { code, language } = req.body;
  if (!code || !language) return next(new AppError('code and language are required', 400));
  next();
};

export const analyzeCode = async (req, res, next) => {
  try {
    validatePayload(req, res, next);
    const result = await analyzeService(req.body);
    res.json({ success: true, analysis: result.output, message: result.message });
  } catch (err) { next(err); }
};

export const generateHint = async (req, res, next) => {
  try {
    validatePayload(req, res, next);
    const result = await generateAIHint(req.body);
    res.json({ success: true, hint: result.output, message: result.message });
  } catch (err) { next(err); }
};

export const explainSolution = async (req, res, next) => {
  try {
    validatePayload(req, res, next);
    const result = await explainService(req.body);
    res.json({ success: true, explanation: result.output, message: result.message });
  } catch (err) { next(err); }
};

export const detectBugs = async (req, res, next) => {
  try {
    validatePayload(req, res, next);
    const result = await detectBugsService(req.body);
    res.json({ success: true, bugs: result.output, message: result.message });
  } catch (err) { next(err); }
};

export const parseResume = async (req, res, next) => {
  try {
    if (!req.file) return next(new AppError('resume file is required', 400));
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8001';
    
    const formData = new FormData();
    const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
    formData.append('file', blob, req.file.originalname);

    const response = await axios.post(`${aiServiceUrl}/api/v1/ai/parse-resume`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    res.json({ success: true, ...response.data });
  } catch (err) {
    next(new AppError(err.response?.data?.detail || err.message, 500));
  }
};

export const matchCandidate = async (req, res, next) => {
  try {
    const { resume_text, job_description } = req.body;
    if (!resume_text || !job_description) {
      return next(new AppError('resume_text and job_description are required', 400));
    }
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8001';
    const response = await axios.post(`${aiServiceUrl}/api/v1/ai/match-candidate`, {
      resume_text,
      job_description
    });
    res.json({ success: true, ...response.data });
  } catch (err) {
    next(new AppError(err.response?.data?.detail || err.message, 500));
  }
};
