import axios from 'axios';

async function main() {
  try {
    // 1. Log in as admin
    const loginRes = await axios.post('http://localhost:5000/api/auth/admin/login', {
      email: 'admin@exposysdatalabs.com',
      password: 'Admin@123'
    });
    const token = loginRes.data.token;
    console.log('Logged in successfully, token retrieved.');

    // 2. Fetch questions
    const questionsRes = await axios.get('http://localhost:5000/api/questions?page=1&limit=1000', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    console.log('=== API RESPONSE ===');
    console.log(JSON.stringify(questionsRes.data, null, 2));

  } catch (err) {
    console.error('API Error:', err.response?.data || err.message);
  }
}

main();
