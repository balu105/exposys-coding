import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://redis:6379';
const client = new IORedis(redisUrl);

client.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});

client.on('connect', () => {
  console.log('[Redis] Connected');
});

export default client;
