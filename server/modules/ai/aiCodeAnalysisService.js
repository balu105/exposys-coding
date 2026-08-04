import axios from 'axios';

const endpoint = process.env.GEMINI_API_URL || 'https://api.openai.com/v1';
const apiKey = process.env.GEMINI_API_KEY;

const client = axios.create({
  baseURL: endpoint,
  timeout: 30000,
  headers: {
    Authorization: apiKey ? `Bearer ${apiKey}` : undefined,
    'Content-Type': 'application/json',
  },
});

const buildPrompt = ({ code, language, context, action }) => {
  return `You are an enterprise AI assistant for a secure coding assessment platform.\n
Action: ${action}\nLanguage: ${language}\nContext: ${context || 'No additional context provided.'}\n
Code:\n${code}\n\nProvide a concise and actionable response.`;
};

const requestCompletion = async (prompt) => {
  if (!apiKey) {
    return {
      success: false,
      message: 'Gemini AI not configured. Set GEMINI_API_KEY in environment.',
      output: '',
    };
  }

  const payload = {
    model: process.env.GEMINI_MODEL || 'gpt-4.1-mini',
    messages: [
      { role: 'system', content: 'You are a helpful AI assistant specialized in coding assessments, bug detection, optimization, and secure execution.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.2,
    max_tokens: 600,
  };

  const response = await client.post('/chat/completions', payload);
  return {
    success: true,
    output: response.data?.choices?.[0]?.message?.content || '',
  };
};

export const analyzeCode = async ({ code, language, context }) => {
  const prompt = buildPrompt({ code, language, context, action: 'Analyze the code for bugs, security issues, and improvements.' });
  return requestCompletion(prompt);
};

export const generateAIHint = async ({ code, language, problemStatement }) => {
  const prompt = buildPrompt({ code, language, context: problemStatement, action: 'Generate a concise AI hint to help the candidate improve the solution.' });
  return requestCompletion(prompt);
};

export const explainSolution = async ({ code, language, problemStatement }) => {
  const prompt = buildPrompt({ code, language, context: problemStatement, action: 'Explain how this solution works and highlight its time and memory complexity.' });
  return requestCompletion(prompt);
};

export const detectBugs = async ({ code, language, context }) => {
  const prompt = buildPrompt({ code, language, context, action: 'Detect potential bugs and edge cases in the code.' });
  return requestCompletion(prompt);
};
