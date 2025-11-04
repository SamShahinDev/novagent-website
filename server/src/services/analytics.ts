import DatabaseService from './database.js';
import RedisService from './redis.js';
import { AnalyticsEvent } from '../types/index.js';

class AnalyticsService {
  private static instance: AnalyticsService;
  private prisma = DatabaseService.getInstance().prisma;
  private redis = RedisService.getInstance();

  private constructor() {}

  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  // Track events in real-time
  public async track(event: AnalyticsEvent): Promise<void> {
    try {
      // Store in Redis for real-time metrics (with TTL)
      await this.storeRealtimeMetric(event);

      // Store in database for long-term analytics
      await this.storeAnalyticsEvent(event);

      // Update aggregated metrics
      await this.updateAggregatedMetrics(event);

    } catch (error) {
      console.error('Failed to track analytics event:', error);
    }
  }

  private async storeRealtimeMetric(event: AnalyticsEvent): Promise<void> {
    const timestamp = new Date();
    const hourKey = this.getHourKey(timestamp);
    const dayKey = this.getDayKey(timestamp);

    // Store hourly metrics (TTL: 48 hours)
    await this.redis.client.multi()
      .hincrby(`analytics:hourly:${hourKey}`, event.event, 1)
      .expire(`analytics:hourly:${hourKey}`, 48 * 3600)
      .hincrby(`analytics:daily:${dayKey}`, event.event, 1)
      .expire(`analytics:daily:${dayKey}`, 30 * 24 * 3600) // 30 days
      .exec();

    // Store event-specific properties
    if (event.properties) {
      for (const [key, value] of Object.entries(event.properties)) {
        if (typeof value === 'string' || typeof value === 'number') {
          await this.redis.client.hincrby(
            `analytics:properties:${event.event}:${key}:${dayKey}`,
            String(value),
            1
          );
          await this.redis.client.expire(
            `analytics:properties:${event.event}:${key}:${dayKey}`,
            30 * 24 * 3600
          );
        }
      }
    }
  }

  private async storeAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
    await this.prisma.analytics.create({
      data: {
        metric: event.event,
        value: 1,
        dimensions: {
          userId: event.userId,
          sessionId: event.sessionId,
          properties: event.properties,
          timestamp: event.timestamp || new Date()
        },
        timestamp: event.timestamp || new Date()
      }
    });
  }

  private async updateAggregatedMetrics(event: AnalyticsEvent): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    // Update daily counters in Redis
    await this.redis.incrementMetric(`daily:${event.event}:${today}`);
    await this.redis.incrementMetric(`total:${event.event}`);

    // Update user-specific metrics if userId is present
    if (event.userId) {
      await this.redis.incrementMetric(`user:${event.userId}:${event.event}`);
    }
  }

  // Real-time metrics queries
  public async getRealtimeMetrics(timeframe: 'hour' | 'day' = 'hour'): Promise<Record<string, number>> {
    const timestamp = new Date();
    const key = timeframe === 'hour' ? 
      `analytics:hourly:${this.getHourKey(timestamp)}` :
      `analytics:daily:${this.getDayKey(timestamp)}`;

    try {
      const metrics = await this.redis.client.hgetall(key);
      
      // Convert string values to numbers
      const result: Record<string, number> = {};
      for (const [metric, value] of Object.entries(metrics)) {
        result[metric] = parseInt(value, 10);
      }

      return result;
    } catch (error) {
      console.error('Failed to get realtime metrics:', error);
      return {};
    }
  }

  public async getTrendData(
    metric: string, 
    days: number = 7
  ): Promise<{ date: string; value: number }[]> {
    const result: { date: string; value: number }[] = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = this.getDayKey(date);
      const dayKey = `analytics:daily:${dateKey}`;

      try {
        const value = await this.redis.client.hget(dayKey, metric);
        result.push({
          date: date.toISOString().split('T')[0],
          value: value ? parseInt(value, 10) : 0
        });
      } catch (error) {
        result.push({
          date: date.toISOString().split('T')[0],
          value: 0
        });
      }
    }

    return result;
  }

  public async getTopEvents(timeframe: 'hour' | 'day' = 'day', limit: number = 10): Promise<{
    event: string;
    count: number;
  }[]> {
    const timestamp = new Date();
    const key = timeframe === 'hour' ? 
      `analytics:hourly:${this.getHourKey(timestamp)}` :
      `analytics:daily:${this.getDayKey(timestamp)}`;

    try {
      const metrics = await this.redis.client.hgetall(key);
      
      const events = Object.entries(metrics)
        .map(([event, count]) => ({
          event,
          count: parseInt(count, 10)
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);

      return events;
    } catch (error) {
      console.error('Failed to get top events:', error);
      return [];
    }
  }

  public async getPropertyBreakdown(
    event: string,
    property: string,
    days: number = 1
  ): Promise<{ value: string; count: number }[]> {
    const result: Record<string, number> = {};

    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayKey = this.getDayKey(date);
      const key = `analytics:properties:${event}:${property}:${dayKey}`;

      try {
        const data = await this.redis.client.hgetall(key);
        
        for (const [value, count] of Object.entries(data)) {
          result[value] = (result[value] || 0) + parseInt(count, 10);
        }
      } catch (error) {
        console.error(`Failed to get property breakdown for ${key}:`, error);
      }
    }

    return Object.entries(result)
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count);
  }

  // Database analytics for long-term insights
  public async getHistoricalData(
    metric: string,
    startDate: Date,
    endDate: Date
  ): Promise<{ date: string; value: number }[]> {
    try {
      const data = await this.prisma.$queryRaw<{ date: string; value: string }[]>`
        SELECT 
          DATE(timestamp) as date,
          SUM(value)::text as value
        FROM analytics
        WHERE metric = ${metric}
          AND timestamp >= ${startDate}
          AND timestamp <= ${endDate}
        GROUP BY DATE(timestamp)
        ORDER BY date ASC
      `;

      return data.map(item => ({
        date: item.date,
        value: parseFloat(item.value)
      }));
    } catch (error) {
      console.error('Failed to get historical data:', error);
      return [];
    }
  }

  public async getFunnelAnalysis(events: string[], timeframe: number = 7): Promise<{
    event: string;
    users: number;
    conversion: number;
  }[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    try {
      const funnelData: { event: string; users: number; conversion: number }[] = [];
      let previousUsers: number | null = null;

      for (const event of events) {
        const result = await this.prisma.$queryRaw<{ count: string }[]>`
          SELECT COUNT(DISTINCT (dimensions->>'userId'))::text as count
          FROM analytics
          WHERE metric = ${event}
            AND timestamp >= ${startDate}
            AND dimensions->>'userId' IS NOT NULL
        `;

        const users = parseInt(result[0]?.count || '0', 10);
        const conversion = previousUsers ? (users / previousUsers) * 100 : 100;

        funnelData.push({
          event,
          users,
          conversion
        });

        previousUsers = users;
      }

      return funnelData;
    } catch (error) {
      console.error('Failed to get funnel analysis:', error);
      return events.map(event => ({ event, users: 0, conversion: 0 }));
    }
  }

  public async getUserJourney(userId: string, limit: number = 50): Promise<{
    event: string;
    timestamp: Date;
    properties?: any;
  }[]> {
    try {
      const events = await this.prisma.analytics.findMany({
        where: {
          dimensions: {
            path: ['userId'],
            equals: userId
          }
        },
        orderBy: {
          timestamp: 'desc'
        },
        take: limit
      });

      return events.map(event => ({
        event: event.metric,
        timestamp: event.timestamp,
        properties: (event.dimensions as any)?.properties
      }));
    } catch (error) {
      console.error('Failed to get user journey:', error);
      return [];
    }
  }

  // Cohort analysis
  public async getCohortData(startDate: Date, endDate: Date): Promise<{
    cohort: string;
    size: number;
    retentionRates: number[];
  }[]> {
    // This would implement cohort analysis based on signup dates
    // and subsequent activity. Simplified version here:
    
    try {
      const cohorts = await this.prisma.$queryRaw<{
        cohort: string;
        size: string;
      }[]>`
        SELECT 
          DATE_TRUNC('week', timestamp) as cohort,
          COUNT(DISTINCT (dimensions->>'userId'))::text as size
        FROM analytics
        WHERE metric = 'signup'
          AND timestamp >= ${startDate}
          AND timestamp <= ${endDate}
        GROUP BY DATE_TRUNC('week', timestamp)
        ORDER BY cohort ASC
      `;

      return cohorts.map(item => ({
        cohort: item.cohort,
        size: parseInt(item.size, 10),
        retentionRates: [] // Would calculate retention rates for each week
      }));
    } catch (error) {
      console.error('Failed to get cohort data:', error);
      return [];
    }
  }

  // Utility methods
  private getHourKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}-${String(date.getHours()).padStart(2, '0')}`;
  }

  private getDayKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  // Cleanup old data
  public async cleanupOldData(): Promise<void> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
      // Clean up database records older than 90 days
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      await this.prisma.analytics.deleteMany({
        where: {
          timestamp: {
            lt: ninetyDaysAgo
          }
        }
      });

      console.log('✅ Analytics cleanup completed');
    } catch (error) {
      console.error('❌ Analytics cleanup failed:', error);
    }
  }
}

export default AnalyticsService;