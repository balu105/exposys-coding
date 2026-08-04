import dotenv from 'dotenv';
dotenv.config({ path: 'server/.env' });

import { generateAccessToken } from './server/security/tokenService.js';
import http from 'http';

const token = generateAccessToken({
  id: 'test-user-id',
  email: 'test@example.com',
  role: 'candidate'
});

const testId = '1d9efb62-e0db-431e-81e9-1d8db8f9b946';

const apiRequest = (path, method, body = null) => {
  return new Promise((resolve, reject) => {
    const payloadString = body ? JSON.stringify(body) : '';
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payloadString)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(payloadString);
    }
    req.end();
  });
};

async function run() {
  try {
    console.log('🏁 Starting Candidate Flow End-to-End Simulation...');

    // 1. Get Test Details
    console.log('\n1. Fetching test details...');
    const details = await apiRequest(`/api/candidate/tests/${testId}`, 'GET');
    console.log('Status:', details.status);
    console.log('Current Section:', details.data.current_section);
    console.log('Questions Count:', details.data.questions?.length);
    console.log('Questions:', details.data.questions?.map(q => ({ id: q.id, title: q.title, type: q.type })));

    if (!details.data.questions || details.data.questions.length === 0) {
      throw new Error('No questions returned for the test!');
    }

    const firstQuestion = details.data.questions[0];

    // If section is MCQ, submit MCQ answers to transition to coding
    let codingDetails = details;
    if (details.data.current_section === 'mcq') {
      console.log('\n2. Submitting MCQ section answers...');
      const mcqAnswers = details.data.questions.map(q => ({
        questionId: q.id,
        selectedOption: 0 // Select first option
      }));
      const mcqSubmit = await apiRequest(`/api/candidate/tests/${testId}/submit-mcq`, 'POST', { answers: mcqAnswers });
      console.log('MCQ Submit Status:', mcqSubmit.status);
      console.log('MCQ Submit Response:', mcqSubmit.data);

      // Fetch details again to verify transition to coding
      console.log('\n3. Re-fetching test details after MCQ submission...');
      codingDetails = await apiRequest(`/api/candidate/tests/${testId}`, 'GET');
      console.log('Status:', codingDetails.status);
      console.log('Current Section:', codingDetails.data.current_section);
      console.log('Coding Questions:', codingDetails.data.questions?.map(q => ({ id: q.id, title: q.title, type: q.type })));
    }

    // 4. Submit Coding Question
    console.log('\n4. Submitting a coding challenge...');
    const codingQuestion = codingDetails.data.questions?.find(q => q.type === 'coding') || { id: 'a377288f-6611-4235-97d7-0548ca9ce4ed' };
    const codePayload = {
      code: 'print(sum(map(int, input().split())))',
      language: 'python',
      testId,
      questionId: codingQuestion.id,
      isFinal: false
    };
    const codingSubmit = await apiRequest('/api/submissions/submit', 'POST', codePayload);
    console.log('Submit Coding Status:', codingSubmit.status);
    console.log('Submit Coding Response:', codingSubmit.data);

    // 5. Final Submission
    console.log('\n5. Submitting final test answers...');
    const finalPayload = {
      testId,
      isFinal: true,
      allCode: {
        [codingQuestion.id]: 'print(sum(map(int, input().split())))'
      },
      language: 'python'
    };
    const finalSubmit = await apiRequest('/api/submissions/submit', 'POST', finalPayload);
    console.log('Final Submit Status:', finalSubmit.status);
    console.log('Final Submit Score:', finalSubmit.data.final_score, '%');
    console.log('Final Submit Breakdown:', finalSubmit.data.results);

    // 6. Get Test Results
    console.log('\n6. Fetching test results screen payload...');
    const results = await apiRequest(`/api/candidate/results/${testId}`, 'GET');
    console.log('Result Status:', results.status);
    console.log('Result Final Score:', results.data.result?.final_score);
    console.log('Result Breakdown:', results.data.result?.results);

    console.log('\n🎉 Simulation completed successfully!');
  } catch (err) {
    console.error('\n❌ Simulation failed:', err);
  }
}

run();
