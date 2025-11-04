import { Router } from 'express';
import { Response } from 'express';
import AnalyticsService from '../services/analytics.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import rateLimiter from '../middleware/rateLimiter.js';
import { validateQuery, analyticsQuerySchema, statsQuerySchema } from '../utils/validation.js';
import { AuthRequest, ApiResponse } from '../types/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { z } from 'zod';

const router = Router();
const analyticsService = AnalyticsService.getInstance();

// Public analytics endpoints (limited data)

// GET /realtime - Get real-time metrics
router.get('/realtime',
  rateLimiter.apiLimiter(),
  validateQuery(z.object({
    timeframe: z.enum(['hour', 'day']).default('hour')
  })),
  asyncHandler(async (req, res: Response) => {
    const { timeframe } = req.query;
    const metrics = await analyticsService.getRealtimeMetrics(timeframe as 'hour' | 'day');

    // Only expose public metrics
    const publicMetrics = {
      signups: metrics.signup_success || 0,
      referrals: metrics.referral_made || 0,
      verifications: metrics.email_verified || 0
    };

    const response: ApiResponse = {
      success: true,
      data: publicMetrics
    };

    res.json(response);
  })
);

// GET /trends - Get trend data for public metrics
router.get('/trends',
  rateLimiter.apiLimiter(),
  validateQuery(z.object({
    metric: z.enum(['signup_success', 'referral_made', 'email_verified']),
    days: z.string().regex(/^\d+$/).transform(val => Math.min(30, Math.max(1, parseInt(val)))).default('7')
  })),
  asyncHandler(async (req, res: Response) => {
    const { metric, days } = req.query;
    const trendData = await analyticsService.getTrendData(metric as string, days as number);

    const response: ApiResponse = {
      success: true,
      data: trendData
    };

    res.json(response);
  })
);

// Protected analytics endpoints (admin only)

// GET /events - Get detailed event analytics
router.get('/events',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(analyticsQuerySchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { event, startDate, endDate, userId, limit } = req.query;

    let data;
    if (userId) {
      data = await analyticsService.getUserJourney(userId as string, limit as number);
    } else if (startDate && endDate) {
      data = await analyticsService.getHistoricalData(
        event as string || 'signup_success',
        new Date(startDate as string),
        new Date(endDate as string)
      );
    } else {
      data = await analyticsService.getTopEvents('day', limit as number);
    }

    const response: ApiResponse = {
      success: true,
      data
    };

    res.json(response);
  })
);

// GET /funnel - Get funnel analysis
router.get('/funnel',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({
    events: z.string().transform(val => val.split(',')),
    timeframe: z.string().regex(/^\d+$/).transform(val => Math.min(90, Math.max(1, parseInt(val)))).default('7')
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { events, timeframe } = req.query;
    const funnelData = await analyticsService.getFunnelAnalysis(
      events as string[],
      timeframe as number
    );

    const response: ApiResponse = {
      success: true,
      data: funnelData
    };

    res.json(response);
  })
);

// GET /cohorts - Get cohort analysis
router.get('/cohorts',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({
    startDate: z.string().datetime(),
    endDate: z.string().datetime()
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { startDate, endDate } = req.query;
    const cohortData = await analyticsService.getCohortData(
      new Date(startDate as string),
      new Date(endDate as string)
    );

    const response: ApiResponse = {
      success: true,
      data: cohortData
    };

    res.json(response);
  })
);

// GET /properties/:event/:property - Get property breakdown
router.get('/properties/:event/:property',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({
    days: z.string().regex(/^\d+$/).transform(val => Math.min(30, Math.max(1, parseInt(val)))).default('1')
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { event, property } = req.params;
    const { days } = req.query;

    const data = await analyticsService.getPropertyBreakdown(
      event,
      property,
      days as number
    );

    const response: ApiResponse = {
      success: true,
      data
    };

    res.json(response);
  })
);

// GET /user/:userId - Get user journey
router.get('/user/:userId',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({
    limit: z.string().regex(/^\d+$/).transform(val => Math.min(200, Math.max(1, parseInt(val)))).default('50')
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { userId } = req.params;
    const { limit } = req.query;

    const journey = await analyticsService.getUserJourney(
      userId,
      limit as number
    );

    const response: ApiResponse = {
      success: true,
      data: journey
    };

    res.json(response);
  })
);

// GET /dashboard - Get analytics dashboard data
router.get('/dashboard',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({
    timeframe: z.enum(['today', 'week', 'month']).default('today'),
    previous: z.enum(['true', 'false']).transform(val => val === 'true').default('false')
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { timeframe, previous } = req.query;

    // Get current period data
    const currentMetrics = await analyticsService.getRealtimeMetrics(
      timeframe === 'today' ? 'day' : 'day'
    );

    // Get trend data
    const days = timeframe === 'today' ? 1 : timeframe === 'week' ? 7 : 30;
    const signupTrend = await analyticsService.getTrendData('signup_success', days);
    const referralTrend = await analyticsService.getTrendData('referral_made', days);

    // Get top events
    const topEvents = await analyticsService.getTopEvents('day', 10);

    const dashboardData = {
      metrics: {
        signups: currentMetrics.signup_success || 0,
        referrals: currentMetrics.referral_made || 0,
        verifications: currentMetrics.email_verified || 0,
        profileUpdates: currentMetrics.profile_updated || 0,
        positionChecks: currentMetrics.position_checked || 0
      },
      trends: {
        signups: signupTrend,
        referrals: referralTrend
      },
      topEvents,
      period: timeframe,
      updatedAt: new Date()
    };

    const response: ApiResponse = {
      success: true,
      data: dashboardData
    };

    res.json(response);
  })
);

// POST /cleanup - Cleanup old analytics data
router.post('/cleanup',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await analyticsService.cleanupOldData();

    const response: ApiResponse = {
      success: true,
      message: 'Analytics cleanup completed successfully'
    };

    res.json(response);
  })
);

export default router;