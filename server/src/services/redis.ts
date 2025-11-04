import Redis from 'ioredis';

class RedisService {
  private static instance: RedisService;
  public client: Redis;

  private constructor() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    
    this.client = new Redis(redisUrl, {
      retryDelayOnFailover: 100,
      enableReadyCheck: true,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    this.client.on('connect', () => {
      console.log('✅ Redis connected successfully');
    });

    this.client.on('error', (error) => {
      console.error('❌ Redis connection error:', error);
    });

    this.client.on('close', () => {
      console.log('🔌 Redis connection closed');
    });
  }

  public static getInstance(): RedisService {
    if (!RedisService.instance) {
      RedisService.instance = new RedisService();
    }
    return RedisService.instance;
  }

  public async connect(): Promise<void> {
    try {
      await this.client.connect();
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    await this.client.disconnect();
  }

  // Cache management
  public async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error(`Error getting key ${key}:`, error);
      return null;
    }
  }

  public async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.setex(key, ttlSeconds, serialized);
      } else {
        await this.client.set(key, serialized);
      }
      return true;
    } catch (error) {
      console.error(`Error setting key ${key}:`, error);
      return false;
    }
  }

  public async del(key: string): Promise<boolean> {
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error(`Error deleting key ${key}:`, error);
      return false;
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`Error checking key ${key}:`, error);
      return false;
    }
  }

  // Real-time features
  public async publish(channel: string, message: any): Promise<void> {
    try {
      await this.client.publish(channel, JSON.stringify(message));
    } catch (error) {
      console.error(`Error publishing to channel ${channel}:`, error);
    }
  }

  public async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    const subscriber = this.client.duplicate();
    
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const parsedMessage = JSON.parse(message);
          callback(parsedMessage);
        } catch (error) {
          console.error('Error parsing message:', error);
        }
      }
    });

    await subscriber.subscribe(channel);
  }

  // Rate limiting
  public async incrementRateLimit(key: string, windowMs: number, maxRequests: number): Promise<{
    allowed: boolean;
    count: number;
    resetTime: number;
  }> {
    try {
      const multi = this.client.multi();
      multi.incr(key);
      multi.expire(key, Math.ceil(windowMs / 1000));
      
      const results = await multi.exec();
      const count = results?.[0]?.[1] as number || 1;
      
      const allowed = count <= maxRequests;
      const resetTime = Date.now() + windowMs;

      return {
        allowed,
        count,
        resetTime,
      };
    } catch (error) {
      console.error(`Error checking rate limit for key ${key}:`, error);
      return {
        allowed: true,
        count: 0,
        resetTime: Date.now() + windowMs,
      };
    }
  }

  // Analytics and metrics
  public async incrementMetric(key: string, increment = 1): Promise<number> {
    try {
      return await this.client.incrby(key, increment);
    } catch (error) {
      console.error(`Error incrementing metric ${key}:`, error);
      return 0;
    }
  }

  public async getMetric(key: string): Promise<number> {
    try {
      const value = await this.client.get(key);
      return value ? parseInt(value, 10) : 0;
    } catch (error) {
      console.error(`Error getting metric ${key}:`, error);
      return 0;
    }
  }

  // Queue position management
  public async updateQueuePosition(userId: string, position: number): Promise<void> {
    await this.set(`queue:position:${userId}`, position, 3600); // 1 hour TTL
  }

  public async getQueuePosition(userId: string): Promise<number | null> {
    return await this.get(`queue:position:${userId}`);
  }

  // Session management
  public async createSession(sessionId: string, userId: string, ttlSeconds = 86400): Promise<void> {
    await this.set(`session:${sessionId}`, { userId, createdAt: new Date() }, ttlSeconds);
  }

  public async getSession(sessionId: string): Promise<{ userId: string; createdAt: Date } | null> {
    return await this.get(`session:${sessionId}`);
  }

  public async deleteSession(sessionId: string): Promise<void> {
    await this.del(`session:${sessionId}`);
  }

  public async healthCheck(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch (error) {
      console.error('Redis health check failed:', error);
      return false;
    }
  }
}

export default RedisService;