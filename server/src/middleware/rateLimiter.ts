import { Request, Response, NextFunction } from 'express';
import RedisService from '../services/redis.js';
import { getClientIP, createRateLimitKey, getEnvironmentVariable } from '../utils/helpers.js';

class RateLimiter {
  private redis = RedisService.getInstance();

  public createLimiter(options: {
    windowMs: number;
    maxRequests: number;
    keyGenerator?: (req: Request) => string;
    skipSuccessfulRequests?: boolean;
    skipFailedRequests?: boolean;
  }) {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        const key = options.keyGenerator ? 
          options.keyGenerator(req) : 
          createRateLimitKey(getClientIP(req), 'default');

        const result = await this.redis.incrementRateLimit(
          key,
          options.windowMs,
          options.maxRequests
        );

        // Set rate limit headers
        res.set({
          'X-RateLimit-Limit': options.maxRequests.toString(),
          'X-RateLimit-Remaining': Math.max(0, options.maxRequests - result.count).toString(),
          'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
          'X-RateLimit-Window': options.windowMs.toString()
        });

        if (!result.allowed) {
          return res.status(429).json({
            success: false,
            error: 'Too many requests',
            retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000)
          });
        }

        next();
      } catch (error) {
        console.error('Rate limiting error:', error);
        // Fail open - allow request if rate limiting fails
        next();
      }
    };
  }

  // Specific rate limiters for different endpoints
  public signupLimiter() {
    return this.createLimiter({
      windowMs: 15 * 60 * 1000, // 15 minutes
      maxRequests: 5, // 5 signups per IP per 15 minutes
      keyGenerator: (req) => createRateLimitKey(getClientIP(req), 'signup')
    });
  }

  public emailVerificationLimiter() {
    return this.createLimiter({
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 10, // 10 verification attempts per IP per hour
      keyGenerator: (req) => createRateLimitKey(getClientIP(req), 'email_verify')
    });
  }

  public profileUpdateLimiter() {
    return this.createLimiter({
      windowMs: 5 * 60 * 1000, // 5 minutes
      maxRequests: 10, // 10 profile updates per IP per 5 minutes
      keyGenerator: (req) => createRateLimitKey(getClientIP(req), 'profile_update')
    });
  }

  public apiLimiter() {
    return this.createLimiter({
      windowMs: parseInt(getEnvironmentVariable('RATE_LIMIT_WINDOW_MS', '900000')), // 15 minutes
      maxRequests: parseInt(getEnvironmentVariable('RATE_LIMIT_MAX_REQUESTS', '100')),
      keyGenerator: (req) => createRateLimitKey(getClientIP(req), 'api')
    });
  }

  public adminLimiter() {
    return this.createLimiter({
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 60, // 60 requests per minute for admin endpoints
      keyGenerator: (req) => createRateLimitKey(getClientIP(req), 'admin')
    });
  }

  // Dynamic rate limiter based on user authentication
  public createUserAwareLimiter(options: {
    windowMs: number;
    maxRequests: number;
    authenticatedMultiplier?: number;
  }) {
    return async (req: any, res: Response, next: NextFunction) => {
      const isAuthenticated = !!req.user;
      const maxRequests = isAuthenticated ? 
        options.maxRequests * (options.authenticatedMultiplier || 2) : 
        options.maxRequests;

      const identifier = isAuthenticated ? req.user.id : getClientIP(req);
      const key = createRateLimitKey(identifier, 'user_aware');

      try {
        const result = await this.redis.incrementRateLimit(
          key,
          options.windowMs,
          maxRequests
        );

        res.set({
          'X-RateLimit-Limit': maxRequests.toString(),
          'X-RateLimit-Remaining': Math.max(0, maxRequests - result.count).toString(),
          'X-RateLimit-Reset': new Date(result.resetTime).toISOString()
        });

        if (!result.allowed) {
          return res.status(429).json({
            success: false,
            error: 'Too many requests',
            retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000)
          });
        }

        next();
      } catch (error) {
        console.error('User-aware rate limiting error:', error);
        next();
      }
    };
  }

  // Sliding window rate limiter for more precise control
  public createSlidingWindowLimiter(options: {
    windowMs: number;
    maxRequests: number;
    keyGenerator?: (req: Request) => string;
  }) {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        const key = options.keyGenerator ? 
          options.keyGenerator(req) : 
          createRateLimitKey(getClientIP(req), 'sliding');
        
        const now = Date.now();
        const windowStart = now - options.windowMs;
        
        // Use Redis sorted set to track requests in sliding window
        const multi = this.redis.client.multi();
        
        // Remove old requests
        multi.zremrangebyscore(key, '-inf', windowStart);
        
        // Count current requests
        multi.zcard(key);
        
        // Add current request
        multi.zadd(key, now, `${now}-${Math.random()}`);
        
        // Set expiry
        multi.expire(key, Math.ceil(options.windowMs / 1000));
        
        const results = await multi.exec();
        const requestCount = results?.[1]?.[1] as number || 0;

        res.set({
          'X-RateLimit-Limit': options.maxRequests.toString(),
          'X-RateLimit-Remaining': Math.max(0, options.maxRequests - requestCount - 1).toString(),
          'X-RateLimit-Reset': new Date(now + options.windowMs).toISOString()
        });

        if (requestCount >= options.maxRequests) {
          return res.status(429).json({
            success: false,
            error: 'Rate limit exceeded',
            retryAfter: Math.ceil(options.windowMs / 1000)
          });
        }

        next();
      } catch (error) {
        console.error('Sliding window rate limiting error:', error);
        next();
      }
    };
  }

  // Burst protection - allow bursts but limit sustained usage
  public createBurstLimiter(options: {
    burstSize: number;
    refillRate: number; // requests per second
    keyGenerator?: (req: Request) => string;
  }) {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        const key = options.keyGenerator ? 
          options.keyGenerator(req) : 
          createRateLimitKey(getClientIP(req), 'burst');

        const now = Date.now();
        const tokenKey = `${key}:tokens`;
        const lastRefillKey = `${key}:last_refill`;

        // Get current token count and last refill time
        const [tokens, lastRefill] = await Promise.all([
          this.redis.client.get(tokenKey),
          this.redis.client.get(lastRefillKey)
        ]);

        const currentTokens = tokens ? parseFloat(tokens) : options.burstSize;
        const lastRefillTime = lastRefill ? parseFloat(lastRefill) : now;

        // Calculate tokens to add based on time elapsed
        const timePassed = (now - lastRefillTime) / 1000;
        const tokensToAdd = timePassed * options.refillRate;
        const newTokenCount = Math.min(options.burstSize, currentTokens + tokensToAdd);

        if (newTokenCount < 1) {
          const waitTime = (1 - newTokenCount) / options.refillRate;
          return res.status(429).json({
            success: false,
            error: 'Rate limit exceeded - burst capacity depleted',
            retryAfter: Math.ceil(waitTime)
          });
        }

        // Consume one token
        const remainingTokens = newTokenCount - 1;

        // Update Redis
        const multi = this.redis.client.multi();
        multi.set(tokenKey, remainingTokens.toString());
        multi.set(lastRefillKey, now.toString());
        multi.expire(tokenKey, 3600); // 1 hour expiry
        multi.expire(lastRefillKey, 3600);
        await multi.exec();

        res.set({
          'X-RateLimit-Burst-Capacity': options.burstSize.toString(),
          'X-RateLimit-Burst-Remaining': Math.floor(remainingTokens).toString(),
          'X-RateLimit-Refill-Rate': options.refillRate.toString()
        });

        next();
      } catch (error) {
        console.error('Burst rate limiting error:', error);
        next();
      }
    };
  }
}

export default new RateLimiter();