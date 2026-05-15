import redis from 'redis';
// Use your Redis server URL. Default is redis://localhost:6379
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = redis.createClient({
  url: redisUrl
});

redisClient.on('connect', () => console.log('Connected to Redis!'));
redisClient.on('error', (err) => console.error('Redis connection error:', err));

// Connect the client
(async () => {
    await redisClient.connect();
})();

export default redisClient;