import axios from 'axios';
import { query } from '../../config/db.js';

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

/**
 * Screen candidate profile and resume text against job requirements.
 * Fallback to keyword matching heuristics if Gemini AI is not configured.
 */
export const screenResume = async (candidate, job) => {
  const candidateSkills = Array.isArray(candidate.skills)
    ? candidate.skills
    : typeof candidate.skills === 'string'
    ? candidate.skills.split(',').map(s => s.trim())
    : [];

  const jobSkillsRequired = Array.isArray(job.skills_required)
    ? job.skills_required
    : typeof job.skills_required === 'string'
    ? JSON.parse(job.skills_required)
    : [];

  // If Gemini API is configured, use LLM for screening
  if (apiKey) {
    try {
      const prompt = `
        You are an advanced Applicant Tracking System (ATS) AI matcher.
        Compare the candidate profile against the job details and calculate an exact matching score out of 100.
        
        CANDIDATE DETAILS:
        Name: ${candidate.full_name}
        College: ${candidate.college_name || 'N/A'}
        Resume: ${candidate.resume_text || 'No resume text uploaded.'}
        Skills List: ${candidateSkills.join(', ')}
        
        JOB DETAILS:
        Title: ${job.title}
        Description: ${job.description}
        Skills Required: ${jobSkillsRequired.join(', ')}
        Requirements: ${job.requirements || 'N/A'}
        
        Respond ONLY with a valid JSON object in this exact format:
        {
          "aiScore": 85,
          "atsMetrics": {
            "skillsMatched": ["React", "JavaScript"],
            "scoreBreakdown": {
              "keywords": 80,
              "education": 90,
              "experience": 85
            }
          }
        }
      `;

      const response = await client.post('/chat/completions', {
        model: process.env.GEMINI_MODEL || 'gpt-4.1-mini',
        messages: [
          { role: 'system', content: 'You are a professional ATS resume-screening parser.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 300,
      });

      const text = response.data?.choices?.[0]?.message?.content?.trim();
      const cleanJsonText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJsonText);
    } catch (err) {
      console.warn('Gemini screening failed. Falling back to keyword matching:', err.message);
    }
  }

  // Fallback Rule-Based Keyword Matcher
  const skillsMatched = [];
  const candidateText = `${candidate.full_name} ${candidate.college_name || ''} ${candidate.resume_text || ''} ${candidateSkills.join(' ')}`.toLowerCase();

  jobSkillsRequired.forEach(skill => {
    if (candidateText.includes(skill.toLowerCase())) {
      skillsMatched.push(skill);
    }
  });

  const skillsMatchRate = jobSkillsRequired.length > 0 ? (skillsMatched.length / jobSkillsRequired.length) : 0.5;
  const keywordScore = Math.round(skillsMatchRate * 100);
  const educationScore = candidate.college_name ? 85 : 50;
  const experienceScore = candidateText.includes('intern') || candidateText.includes('experience') || candidateText.includes('project') ? 80 : 60;

  const aiScore = Math.round((keywordScore * 0.5) + (educationScore * 0.25) + (experienceScore * 0.25));

  return {
    aiScore: Math.min(100, Math.max(0, aiScore)),
    atsMetrics: {
      skillsMatched,
      scoreBreakdown: {
        keywords: keywordScore,
        education: educationScore,
        experience: experienceScore
      }
    }
  };
};
