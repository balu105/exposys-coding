import { analyzeCode as analyzeService, generateAIHint, explainSolution as explainService, detectBugs as detectBugsService } from '../services/aiCodeAnalysisService.js';
import { AppError } from '../middlewares/errorHandler.js';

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
