import { PrismaClient, WaitlistEntry, WaitlistStatus, Priority, ActivityType } from '@prisma/client';
import DatabaseService from './database.js';
import RedisService from './redis.js';
import EmailService from './email.js';
import AnalyticsService from './analytics.js';
import { 
  SignupRequest, 
  UpdateProfileRequest, 
  WaitlistStats, 
  ReferralStats, 
  PositionInfo,
  GeolocationData
} from '../types/index.js';
import { generateReferralCode, calculateCompletionScore } from '../utils/helpers.js';

class WaitlistService {
  private prisma: PrismaClient;
  private redis: RedisService;
  private emailService: EmailService;
  private analyticsService: AnalyticsService;

  constructor() {
    this.prisma = DatabaseService.getInstance().prisma;
    this.redis = RedisService.getInstance();
    this.emailService = EmailService.getInstance();
    this.analyticsService = AnalyticsService.getInstance();
  }

  public async signup(data: SignupRequest, ipAddress?: string, userAgent?: string): Promise<{
    entry: WaitlistEntry;
    position: number;
    isNewSignup: boolean;
  }> {
    // Check if user already exists
    const existingEntry = await this.prisma.waitlistEntry.findUnique({
      where: { email: data.email }
    });

    if (existingEntry) {
      return {
        entry: existingEntry,
        position: existingEntry.queuePosition,
        isNewSignup: false
      };
    }

    // Get geolocation data if available
    let geoData: GeolocationData = {};
    if (ipAddress) {
      geoData = await this.getGeolocationData(ipAddress);
    }

    // Handle referral
    let referrer: WaitlistEntry | null = null;
    let bonusPositions = 0;

    if (data.referralCode) {
      referrer = await this.prisma.waitlistEntry.findUnique({
        where: { referralCode: data.referralCode }
      });

      if (referrer) {
        // Update referrer's count and give them bonus positions
        await this.prisma.waitlistEntry.update({
          where: { id: referrer.id },
          data: {
            referralCount: { increment: 1 },
            bonusPositions: { increment: 2 } // 2 positions per referral
          }
        });

        // New user gets 1 bonus position for being referred
        bonusPositions = 1;

        // Log referral activity
        await this.logActivity(referrer.id, ActivityType.REFERRAL_MADE, 'Referred a new user');
      }
    }

    // Calculate completion score
    const completionScore = calculateCompletionScore(data);
    
    // Create waitlist entry
    const entry = await this.prisma.waitlistEntry.create({
      data: {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        company: data.company,
        jobTitle: data.jobTitle,
        industry: data.industry,
        companySize: data.companySize,
        useCase: data.useCase,
        phoneNumber: data.phoneNumber,
        linkedinUrl: data.linkedinUrl,
        twitterHandle: data.twitterHandle,
        websiteUrl: data.websiteUrl,
        
        referralCode: generateReferralCode(),
        referredBy: data.referralCode,
        bonusPositions,
        
        completionScore,
        profileComplete: completionScore >= 80,
        
        source: data.source,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        utmContent: data.utmContent,
        utmTerm: data.utmTerm,
        referrerUrl: data.referrerUrl,
        ipAddress,
        userAgent,
        
        country: geoData.country,
        region: geoData.region,
        city: geoData.city,
        timezone: geoData.timezone,
      }
    });

    // Calculate actual position (accounting for bonus positions)
    const actualPosition = Math.max(1, entry.queuePosition - bonusPositions);

    // Log signup activity
    await this.logActivity(entry.id, ActivityType.SIGNUP, 'User signed up for waitlist');

    // Send verification email
    await this.emailService.sendVerificationEmail(entry);

    // Update real-time stats
    await this.updateRealtimeStats();

    // Publish real-time event
    await this.redis.publish('waitlist:signup', {
      id: entry.id,
      email: entry.email,
      position: actualPosition,
      industry: entry.industry,
      company: entry.company,
      timestamp: new Date()
    });

    return {
      entry,
      position: actualPosition,
      isNewSignup: true
    };
  }

  public async updateProfile(id: string, data: UpdateProfileRequest): Promise<WaitlistEntry> {
    const existingEntry = await this.prisma.waitlistEntry.findUnique({
      where: { id }
    });

    if (!existingEntry) {
      throw new Error('Waitlist entry not found');
    }

    // Calculate new completion score
    const updatedData = { ...existingEntry, ...data };
    const completionScore = calculateCompletionScore(updatedData);

    const entry = await this.prisma.waitlistEntry.update({
      where: { id },
      data: {
        ...data,
        completionScore,
        profileComplete: completionScore >= 80,
        lastActive: new Date()
      }
    });

    // Log activity
    await this.logActivity(id, ActivityType.PROFILE_UPDATED, 'Profile updated');

    return entry;
  }

  public async verifyEmail(token: string): Promise<WaitlistEntry> {
    const entry = await this.prisma.waitlistEntry.findUnique({
      where: { emailToken: token }
    });

    if (!entry) {
      throw new Error('Invalid verification token');
    }

    const updatedEntry = await this.prisma.waitlistEntry.update({
      where: { id: entry.id },
      data: {
        emailVerified: true,
        emailToken: null,
        bonusPositions: { increment: 1 } // Bonus for verifying email
      }
    });

    // Log activity
    await this.logActivity(entry.id, ActivityType.EMAIL_VERIFIED, 'Email verified');

    // Send welcome email
    await this.emailService.sendWelcomeEmail(updatedEntry);

    return updatedEntry;
  }

  public async getPositionInfo(id: string): Promise<PositionInfo> {
    const entry = await this.prisma.waitlistEntry.findUnique({
      where: { id }
    });

    if (!entry) {
      throw new Error('Waitlist entry not found');
    }

    // Calculate actual position
    const actualPosition = Math.max(1, entry.queuePosition - entry.bonusPositions);
    
    // Get total people ahead
    const totalAhead = actualPosition - 1;
    
    // Estimate wait time (rough calculation)
    const averageInviteRate = 50; // invites per week
    const estimatedWeeks = Math.ceil(totalAhead / averageInviteRate);
    const estimatedWaitTime = estimatedWeeks <= 1 ? 'Less than a week' : 
                              estimatedWeeks <= 4 ? `${estimatedWeeks} weeks` : 
                              `${Math.ceil(estimatedWeeks / 4)} months`;

    // Get position change from cache
    const cachedPosition = await this.redis.getQueuePosition(id) || actualPosition;
    const positionChange = cachedPosition - actualPosition;

    // Update cached position
    await this.redis.updateQueuePosition(id, actualPosition);

    return {
      currentPosition: actualPosition,
      totalAhead,
      estimatedWaitTime,
      positionChange,
      lastUpdated: new Date()
    };
  }

  public async getReferralStats(id: string): Promise<ReferralStats> {
    const entry = await this.prisma.waitlistEntry.findUnique({
      where: { id },
      include: {
        referrals: {
          select: {
            email: true,
            createdAt: true,
            status: true
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!entry) {
      throw new Error('Waitlist entry not found');
    }

    return {
      referralCode: entry.referralCode,
      referralCount: entry.referralCount,
      bonusPositions: entry.bonusPositions,
      referrals: entry.referrals
    };
  }

  public async getWaitlistStats(): Promise<WaitlistStats> {
    // Try to get from cache first
    const cached = await this.redis.get<WaitlistStats>('waitlist:stats');
    if (cached) {
      return cached;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalSignups,
      todaySignups,
      weeklySignups,
      monthlySignups,
      averagePositionResult,
      topIndustries,
      topCompanySizes,
      geographicDistribution,
      totalReferrals,
      topReferrers,
      completionStats
    ] = await Promise.all([
      this.prisma.waitlistEntry.count(),
      this.prisma.waitlistEntry.count({
        where: { createdAt: { gte: todayStart } }
      }),
      this.prisma.waitlistEntry.count({
        where: { createdAt: { gte: weekStart } }
      }),
      this.prisma.waitlistEntry.count({
        where: { createdAt: { gte: monthStart } }
      }),
      this.prisma.waitlistEntry.aggregate({
        _avg: { queuePosition: true }
      }),
      this.prisma.waitlistEntry.groupBy({
        by: ['industry'],
        _count: { industry: true },
        where: { industry: { not: null } },
        orderBy: { _count: { industry: 'desc' } },
        take: 10
      }),
      this.prisma.waitlistEntry.groupBy({
        by: ['companySize'],
        _count: { companySize: true },
        where: { companySize: { not: null } },
        orderBy: { _count: { companySize: 'desc' } },
        take: 10
      }),
      this.prisma.waitlistEntry.groupBy({
        by: ['country'],
        _count: { country: true },
        where: { country: { not: null } },
        orderBy: { _count: { country: 'desc' } },
        take: 20
      }),
      this.prisma.waitlistEntry.aggregate({
        _sum: { referralCount: true }
      }),
      this.prisma.waitlistEntry.findMany({
        select: { email: true, referralCount: true },
        where: { referralCount: { gt: 0 } },
        orderBy: { referralCount: 'desc' },
        take: 10
      }),
      this.prisma.waitlistEntry.aggregate({
        _avg: { completionScore: true },
        _count: {
          _all: true,
        }
      })
    ]);

    // Get signup trend data
    const signupTrend = await this.getSignupTrend();

    const stats: WaitlistStats = {
      totalSignups,
      todaySignups,
      weeklySignups,
      monthlySignups,
      averagePosition: Math.round(averagePositionResult._avg.queuePosition || 0),
      topIndustries: topIndustries.map(item => ({
        industry: item.industry || 'Unknown',
        count: item._count.industry
      })),
      topCompanySizes: topCompanySizes.map(item => ({
        size: item.companySize || 'Unknown',
        count: item._count.companySize
      })),
      geographicDistribution: geographicDistribution.map(item => ({
        country: item.country || 'Unknown',
        count: item._count.country
      })),
      signupTrend,
      referralStats: {
        totalReferrals: totalReferrals._sum.referralCount || 0,
        topReferrers: topReferrers.map(user => ({
          email: this.maskEmail(user.email),
          referralCount: user.referralCount
        }))
      },
      completionStats: {
        averageCompletionScore: Math.round(completionStats._avg.completionScore || 0),
        fullyCompleted: await this.prisma.waitlistEntry.count({
          where: { profileComplete: true }
        }),
        partiallyCompleted: await this.prisma.waitlistEntry.count({
          where: { profileComplete: false }
        })
      }
    };

    // Cache for 5 minutes
    await this.redis.set('waitlist:stats', stats, 300);

    return stats;
  }

  private async getSignupTrend(): Promise<{ date: string; count: number }[]> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    const signups = await this.prisma.$queryRaw<{ date: string; count: number }[]>`
      SELECT 
        DATE(created_at) as date,
        COUNT(*)::integer as count
      FROM waitlist_entries
      WHERE created_at >= ${thirtyDaysAgo}
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;

    return signups.map(item => ({
      date: item.date,
      count: Number(item.count)
    }));
  }

  private async updateRealtimeStats(): Promise<void> {
    const stats = await this.getWaitlistStats();
    await this.redis.publish('waitlist:stats_update', stats);
  }

  private async logActivity(
    waitlistEntryId: string, 
    type: ActivityType, 
    description: string, 
    metadata?: any
  ): Promise<void> {
    await this.prisma.activity.create({
      data: {
        waitlistEntryId,
        type,
        description,
        metadata
      }
    });
  }

  private async getGeolocationData(ipAddress: string): Promise<GeolocationData> {
    // Implementation would use a geolocation service like IPInfo or MaxMind
    // For now, return empty object
    return {};
  }

  private maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    const maskedLocal = localPart.substring(0, 2) + '***' + localPart.slice(-1);
    return `${maskedLocal}@${domain}`;
  }

  public async inviteUser(id: string): Promise<WaitlistEntry> {
    const entry = await this.prisma.waitlistEntry.update({
      where: { id },
      data: {
        status: WaitlistStatus.INVITED,
        priority: Priority.HIGH
      }
    });

    // Send invitation email
    await this.emailService.sendEarlyAccessInvitation(entry);

    return entry;
  }

  public async validateReferralCode(code: string): Promise<WaitlistEntry | null> {
    return await this.prisma.waitlistEntry.findUnique({
      where: { referralCode: code },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        company: true,
        email: false, // Don't expose email
        referralCode: true
      }
    });
  }

  public async getLeaderboard(limit: number = 10): Promise<Array<{
    rank: number;
    name: string;
    company?: string;
    referralCount: number;
    bonusPositions: number;
  }>> {
    const topReferrers = await this.prisma.waitlistEntry.findMany({
      where: {
        referralCount: { gt: 0 }
      },
      select: {
        firstName: true,
        lastName: true,
        company: true,
        referralCount: true,
        bonusPositions: true
      },
      orderBy: {
        referralCount: 'desc'
      },
      take: limit
    });

    return topReferrers.map((user, index) => ({
      rank: index + 1,
      name: user.firstName ? 
        `${user.firstName} ${user.lastName || ''}`.trim() : 
        'Anonymous User',
      company: user.company,
      referralCount: user.referralCount,
      bonusPositions: user.bonusPositions
    }));
  }

  public async resendVerificationEmail(id: string): Promise<void> {
    const entry = await this.prisma.waitlistEntry.findUnique({
      where: { id }
    });

    if (!entry) {
      throw new Error('Waitlist entry not found');
    }

    if (entry.emailVerified) {
      throw new Error('Email is already verified');
    }

    await this.emailService.sendVerificationEmail(entry);
  }

  public async removeFromWaitlist(id: string): Promise<void> {
    await this.prisma.waitlistEntry.update({
      where: { id },
      data: {
        status: WaitlistStatus.INACTIVE
      }
    });
  }

  public async exportWaitlist(format: string = 'csv'): Promise<string> {
    const entries = await this.prisma.waitlistEntry.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        activities: {
          take: 1,
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (format === 'csv') {
      const headers = [
        'Email', 'Name', 'Company', 'Position', 'Status', 'Verified', 
        'Referrals', 'Completion Score', 'Created At'
      ];
      
      const rows = entries.map(entry => [
        entry.email,
        `${entry.firstName || ''} ${entry.lastName || ''}`.trim(),
        entry.company || '',
        Math.max(1, entry.queuePosition - entry.bonusPositions),
        entry.status,
        entry.emailVerified ? 'Yes' : 'No',
        entry.referralCount,
        entry.completionScore,
        entry.createdAt.toISOString()
      ]);

      return [headers, ...rows].map(row => 
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      ).join('\n');
    }

    return JSON.stringify(entries, null, 2);
  }

  public async bulkInvite(count: number, criteria?: any): Promise<number> {
    let whereClause: any = {
      status: WaitlistStatus.ACTIVE,
      emailVerified: true
    };

    if (criteria) {
      if (criteria.minCompletionScore) {
        whereClause.completionScore = { gte: criteria.minCompletionScore };
      }
      if (criteria.industries?.length) {
        whereClause.industry = { in: criteria.industries };
      }
      if (criteria.companySizes?.length) {
        whereClause.companySize = { in: criteria.companySizes };
      }
      if (criteria.verified !== undefined) {
        whereClause.emailVerified = criteria.verified;
      }
    }

    const candidates = await this.prisma.waitlistEntry.findMany({
      where: whereClause,
      orderBy: [
        { completionScore: 'desc' },
        { queuePosition: 'asc' }
      ],
      take: count
    });

    let invitedCount = 0;
    for (const candidate of candidates) {
      try {
        await this.inviteUser(candidate.id);
        invitedCount++;
      } catch (error) {
        console.error(`Failed to invite user ${candidate.id}:`, error);
      }
    }

    return invitedCount;
  }

  public async searchWaitlist(params: {
    query?: string;
    status?: string;
    industry?: string;
    companySize?: string;
    verified?: boolean;
    page: number;
    limit: number;
  }): Promise<{
    data: WaitlistEntry[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  }> {
    let whereClause: any = {};

    if (params.query) {
      whereClause.OR = [
        { email: { contains: params.query, mode: 'insensitive' } },
        { firstName: { contains: params.query, mode: 'insensitive' } },
        { lastName: { contains: params.query, mode: 'insensitive' } },
        { company: { contains: params.query, mode: 'insensitive' } }
      ];
    }

    if (params.status) {
      whereClause.status = params.status;
    }

    if (params.industry) {
      whereClause.industry = params.industry;
    }

    if (params.companySize) {
      whereClause.companySize = params.companySize;
    }

    if (params.verified !== undefined) {
      whereClause.emailVerified = params.verified;
    }

    const [total, data] = await Promise.all([
      this.prisma.waitlistEntry.count({ where: whereClause }),
      this.prisma.waitlistEntry.findMany({
        where: whereClause,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const totalPages = Math.ceil(total / params.limit);

    return {
      data,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages,
        hasNext: params.page < totalPages,
        hasPrev: params.page > 1
      }
    };
  }
}

export default WaitlistService;