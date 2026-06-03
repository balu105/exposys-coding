import Redis from 'ioredis';

// Bypass CLIENT commands (like SETNAME, SETINFO) for compatibility with mock Redis servers
const originalClient = Redis.prototype.client;

Redis.prototype.client = function (...args) {
  const subcommand = args[0]?.toString().toLowerCase();
  if (subcommand === 'setname' || subcommand === 'setinfo' || subcommand === 'id') {
    return Promise.resolve('OK');
  }
  if (typeof originalClient === 'function') {
    return originalClient.apply(this, args);
  }
  return Promise.resolve('OK');
};

console.log('[Redis] Applied compatibility patch for mock Redis server');
