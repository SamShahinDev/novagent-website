import { Request, Response } from 'express';
import WaitlistService from '../services/waitlist.js';
import AnalyticsService from '../services/analytics.js';
import { 
  SignupRequest, 
  UpdateProfileRequest, 
  AuthRequest, 
  ApiResponse,
  PositionInfo,
  ReferralStats,
  WaitlistStats
} from '../types/index.js';
import { 
  getClientIP, 
  getUserAgent, 
  extractUtmParameters, 
  parseReferrerUrl 
} from '../utils/helpers.js';
import { 
  ConflictError, 
  NotFoundError, 
  ValidationError,
  asyncHandler 
} from '../middleware/errorHandler.js';

class WaitlistController {
  private waitlistService = new WaitlistService();
  private analyticsService = AnalyticsService.getInstance();

  // POST /api/waitlist/signup
  public signup = asyncHandler(async (req: Request, res: Response) => {
    const data: SignupRequest = {
      ...req.body,
      ...extractUtmParameters(req.query),
      referrerUrl: parseReferrerUrl(req.headers.referer as string)
    };

    const ipAddress = getClientIP(req);
    const userAgent = getUserAgent(req);

    // Track signup attempt
    await this.analyticsService.track({
      event: 'signup_attempt',
      properties: {
        email: data.email,
        source: data.source,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        hasReferral: !!data.referralCode,
        ipAddress,
        userAgent
      }
    });

    const result = await this.waitlistService.signup(data, ipAddress, userAgent);

    // Track successful signup
    if (result.isNewSignup) {
      await this.analyticsService.track({
        event: 'signup_success',
        userId: result.entry.id,
        properties: {
          position: result.position,
          industry: result.entry.industry,
          companySize: result.entry.companySize,
          completionScore: result.entry.completionScore,
          hasReferral: !!result.entry.referredBy
        }
      });
    }

    const response: ApiResponse = {
      success: true,
      data: {
        id: result.entry.id,
        email: result.entry.email,
        position: result.position,
        referralCode: result.entry.referralCode,
        completionScore: result.entry.completionScore,
        emailVerified: result.entry.emailVerified,
        isNewSignup: result.isNewSignup
      },
      message: result.isNewSignup ? 
        'Successfully joined the waitlist!' : 
        'You are already on the waitlist.'
    };

    res.status(result.isNewSignup ? 201 : 200).json(response);
  });

  // POST /api/waitlist/:id/verify-email
  public verifyEmail = asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.body;

    if (!token) {
      throw new ValidationError('Verification token is required');
    }

    const entry = await this.waitlistService.verifyEmail(token);

    // Track email verification
    await this.analyticsService.track({
      event: 'email_verified',
      userId: entry.id,
      properties: {
        position: Math.max(1, entry.queuePosition - entry.bonusPositions)
      }
    });

    const response: ApiResponse = {
      success: true,
      data: {
        id: entry.id,
        email: entry.email,
        emailVerified: true,
        bonusPositions: entry.bonusPositions
      },
      message: 'Email verified successfully!'
    };

    res.json(response);
  });

  // PUT /api/waitlist/:id/profile
  public updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const data: UpdateProfileRequest = req.body;

    // Ensure user can only update their own profile
    if (req.user?.id !== id && !req.user?.isAdmin) {
      throw new ValidationError('Cannot update another user\'s profile');
    }

    const entry = await this.waitlistService.updateProfile(id, data);

    // Track profile update
    await this.analyticsService.track({
      event: 'profile_updated',
      userId: entry.id,
      properties: {
        completionScore: entry.completionScore,
        profileComplete: entry.profileComplete,
        fieldsUpdated: Object.keys(data).length
      }
    });

    const response: ApiResponse = {
      success: true,
      data: {
        id: entry.id,
        completionScore: entry.completionScore,
        profileComplete: entry.profileComplete,
        lastActive: entry.lastActive
      },
      message: 'Profile updated successfully!'
    };

    res.json(response);
  });

  // GET /api/waitlist/:id/position
  public getPosition = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    // Ensure user can only view their own position
    if (req.user?.id !== id && !req.user?.isAdmin) {
      throw new ValidationError('Cannot view another user\'s position');
    }

    const positionInfo: PositionInfo = await this.waitlistService.getPositionInfo(id);

    // Track position check
    await this.analyticsService.track({
      event: 'position_checked',
      userId: id,
      properties: {
        currentPosition: positionInfo.currentPosition,
        positionChange: positionInfo.positionChange
      }
    });

    const response: ApiResponse<PositionInfo> = {
      success: true,
      data: positionInfo
    };

    res.json(response);
  });

  // GET /api/waitlist/:id/referrals
  public getReferralStats = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    // Ensure user can only view their own referrals
    if (req.user?.id !== id && !req.user?.isAdmin) {
      throw new ValidationError('Cannot view another user\'s referrals');
    }

    const referralStats: ReferralStats = await this.waitlistService.getReferralStats(id);

    // Track referral stats view
    await this.analyticsService.track({
      event: 'referral_stats_viewed',
      userId: id,
      properties: {
        referralCount: referralStats.referralCount,
        bonusPositions: referralStats.bonusPositions
      }
    });

    const response: ApiResponse<ReferralStats> = {
      success: true,
      data: referralStats
    };

    res.json(response);
  });

  // GET /api/waitlist/stats
  public getStats = asyncHandler(async (req: Request, res: Response) => {
    const stats: WaitlistStats = await this.waitlistService.getWaitlistStats();

    // Track stats view
    await this.analyticsService.track({
      event: 'stats_viewed',
      properties: {
        totalSignups: stats.totalSignups,
        ipAddress: getClientIP(req)
      }
    });

    const response: ApiResponse<WaitlistStats> = {
      success: true,
      data: stats
    };

    res.json(response);
  });

  // GET /api/waitlist/validate-referral/:code
  public validateReferral = asyncHandler(async (req: Request, res: Response) => {
    const { code } = req.params;

    if (!code || code.length !== 8) {
      throw new ValidationError('Invalid referral code format');
    }

    const entry = await this.waitlistService.validateReferralCode(code);

    if (!entry) {
      throw new NotFoundError('Referral code');
    }

    const response: ApiResponse = {
      success: true,
      data: {
        isValid: true,
        referrerName: entry.firstName ? 
          `${entry.firstName} ${entry.lastName || ''}`.trim() : 
          'A NovaGent user',
        referrerCompany: entry.company || null
      },
      message: 'Valid referral code'
    };

    res.json(response);
  });

  // GET /api/waitlist/leaderboard
  public getLeaderboard = asyncHandler(async (req: Request, res: Response) => {
    const { limit = '10' } = req.query;
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));

    const leaderboard = await this.waitlistService.getLeaderboard(limitNum);

    // Track leaderboard view
    await this.analyticsService.track({
      event: 'leaderboard_viewed',
      properties: {
        limit: limitNum,
        ipAddress: getClientIP(req)
      }
    });

    const response: ApiResponse = {
      success: true,
      data: leaderboard
    };

    res.json(response);
  });

  // POST /api/waitlist/:id/resend-verification
  public resendVerification = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    // Ensure user can only resend their own verification
    if (req.user?.id !== id && !req.user?.isAdmin) {
      throw new ValidationError('Cannot resend verification for another user');
    }

    await this.waitlistService.resendVerificationEmail(id);

    // Track verification resend
    await this.analyticsService.track({
      event: 'verification_resent',
      userId: id
    });

    const response: ApiResponse = {
      success: true,
      message: 'Verification email sent successfully!'
    };

    res.json(response);
  });

  // DELETE /api/waitlist/:id
  public removeFromWaitlist = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    // Ensure user can only remove themselves or admin can remove anyone
    if (req.user?.id !== id && !req.user?.isAdmin) {
      throw new ValidationError('Cannot remove another user from waitlist');
    }

    await this.waitlistService.removeFromWaitlist(id);

    // Track removal
    await this.analyticsService.track({
      event: 'waitlist_removed',
      userId: id,
      properties: {
        removedBy: req.user?.isAdmin ? 'admin' : 'self'
      }
    });

    const response: ApiResponse = {
      success: true,
      message: 'Successfully removed from waitlist'
    };

    res.json(response);
  });

  // GET /api/waitlist/export (Admin only)
  public exportWaitlist = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { format = 'csv' } = req.query;

    const data = await this.waitlistService.exportWaitlist(format as string);

    // Set appropriate headers for file download
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `novagent-waitlist-${timestamp}.${format}`;

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv' : 'application/json');

    // Track export
    await this.analyticsService.track({
      event: 'waitlist_exported',
      userId: req.user?.id,
      properties: {
        format,
        recordCount: Array.isArray(data) ? data.length : 0
      }
    });

    res.send(data);
  });

  // POST /api/waitlist/bulk-invite (Admin only)
  public bulkInvite = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { count, criteria } = req.body;

    const invitedCount = await this.waitlistService.bulkInvite(count, criteria);

    // Track bulk invite
    await this.analyticsService.track({
      event: 'bulk_invite_sent',
      userId: req.user?.id,
      properties: {
        requestedCount: count,
        actualCount: invitedCount,
        criteria
      }
    });

    const response: ApiResponse = {
      success: true,
      data: {
        invitedCount
      },
      message: `Successfully invited ${invitedCount} users`
    };

    res.json(response);
  });

  // GET /api/waitlist/search (Admin only)
  public searchWaitlist = asyncHandler(async (req: Request, res: Response) => {
    const {
      q,
      status,
      industry,
      companySize,
      verified,
      page = '1',
      limit = '20'
    } = req.query;

    const searchParams = {
      query: q as string,
      status: status as string,
      industry: industry as string,
      companySize: companySize as string,
      verified: verified === 'true',
      page: parseInt(page as string),
      limit: parseInt(limit as string)
    };

    const results = await this.waitlistService.searchWaitlist(searchParams);

    const response: ApiResponse = {
      success: true,
      data: results.data,
      pagination: results.pagination
    };

    res.json(response);
  });
}

export default new WaitlistController();