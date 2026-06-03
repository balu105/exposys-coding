import api from './api';

export interface ExecutionResult {
  status: string;
  status_description: string;
  stdout: string;
  stderr: string;
  compile_output: string;
  time: string;
  memory: string;
}

export interface TestCaseResult {
  label: string;
  expected_output: string;
  actual_output: string;
  passed: boolean;
  status: string;
  time_ms: number;
  memory_kb: number;
  error_message: string;
}

export const runCode = async (payload: { code: string; language: string; stdin?: string; testId?: string; questionId?: string; expected?: string; }) => {
  return api.post('/submissions/run', payload);
};

export const submitCode = async (payload: { code: string; language: string; testId: string; questionId: string; isFinal?: boolean; allCode?: Record<string, string>; }) => {
  return api.post('/submissions/submit', payload);
};

export const fetchAIAnalysis = async (payload: { code: string; language: string; context?: string; }) => {
  return api.post('/ai/analyze', payload);
};

export const fetchAISuggestion = async (payload: { code: string; language: string; problemStatement?: string; }) => {
  return api.post('/ai/hint', payload);
};
