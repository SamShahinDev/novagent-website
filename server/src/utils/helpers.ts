import crypto from 'crypto';
import { SignupRequest, UpdateProfileRequest } from '../types/index.js';

export function generateReferralCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function calculateCompletionScore(data: Partial<SignupRequest | UpdateProfileRequest>): number {
  let score = 0;
  const fields = {
    email: 15,
    firstName: 10,
    lastName: 10,
    company: 12,
    jobTitle: 10,
    industry: 8,
    companySize: 6,
    useCase: 15,
    phoneNumber: 5,
    linkedinUrl: 4,
    twitterHandle: 2,
    websiteUrl: 3
  };

  for (const [field, points] of Object.entries(fields)) {
    if (data[field as keyof typeof data]) {
      score += points;
    }
  }

  return Math.min(100, score);
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePhoneNumber(phone: string): boolean {
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
  return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

export function validateUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function sanitizeString(str: string): string {
  return str.trim().replace(/[<>\"'&]/g, '');
}

export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (localPart.length <= 3) return email;
  const maskedLocal = localPart.substring(0, 2) + '***' + localPart.slice(-1);
  return `${maskedLocal}@${domain}`;
}

export function getClientIP(req: any): string {
  return req.ip ||
         req.connection?.remoteAddress ||
         req.socket?.remoteAddress ||
         req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         req.headers['x-real-ip'] ||
         'unknown';
}

export function getUserAgent(req: any): string {
  return req.headers['user-agent'] || 'unknown';
}

export function parseReferrerUrl(referrer?: string): string | undefined {
  if (!referrer) return undefined;
  
  try {
    const url = new URL(referrer);
    return url.hostname + url.pathname;
  } catch {
    return referrer;
  }
}

export function extractUtmParameters(query: any): {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
} {
  return {
    utmSource: query.utm_source,
    utmMedium: query.utm_medium,
    utmCampaign: query.utm_campaign,
    utmContent: query.utm_content,
    utmTerm: query.utm_term
  };
}

export function generateSessionId(): string {
  return crypto.randomUUID();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, hashedPassword: string): boolean {
  const [salt, hash] = hashedPassword.split(':');
  const verifyHash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return hash === verifyHash;
}

export function createJWT(payload: object, secret: string, expiresIn: string = '24h'): string {
  const header = {
    alg: 'HS256',
    typ: 'JWT'
  };

  const now = Math.floor(Date.now() / 1000);
  const exp = now + parseTimeToSeconds(expiresIn);

  const jwtPayload = {
    ...payload,
    iat: now,
    exp
  };

  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(jwtPayload)).toString('base64url');
  
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

export function verifyJWT(token: string, secret: string): any {
  try {
    const [encodedHeader, encodedPayload, signature] = token.split('.');
    
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64url');

    if (signature !== expectedSignature) {
      throw new Error('Invalid signature');
    }

    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString());
    
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }

    return payload;
  } catch (error) {
    throw new Error('Invalid token');
  }
}

function parseTimeToSeconds(timeString: string): number {
  const match = timeString.match(/^(\d+)([smhd])$/);
  if (!match) return 3600; // Default to 1 hour

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case 's': return value;
    case 'm': return value * 60;
    case 'h': return value * 3600;
    case 'd': return value * 86400;
    default: return 3600;
  }
}

export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export function estimateWaitTime(position: number, averageInviteRate: number = 50): string {
  const estimatedWeeks = Math.ceil(position / averageInviteRate);
  
  if (estimatedWeeks <= 1) return 'Less than a week';
  if (estimatedWeeks <= 4) return `${estimatedWeeks} weeks`;
  
  const months = Math.ceil(estimatedWeeks / 4);
  return months === 1 ? '1 month' : `${months} months`;
}

export function isValidIndustry(industry: string): boolean {
  const validIndustries = [
    'Technology',
    'Healthcare',
    'Finance',
    'Education',
    'E-commerce',
    'Manufacturing',
    'Marketing',
    'Consulting',
    'Real Estate',
    'Media',
    'Non-profit',
    'Government',
    'Other'
  ];
  
  return validIndustries.includes(industry);
}

export function isValidCompanySize(size: string): boolean {
  const validSizes = [
    '1-10',
    '11-50',
    '51-200',
    '201-500',
    '501-1000',
    '1000+'
  ];
  
  return validSizes.includes(size);
}

export function createRateLimitKey(identifier: string, action: string): string {
  return `rate_limit:${action}:${identifier}`;
}

export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

export function getEnvironmentVariable(name: string, defaultValue?: string): string {
  const value = process.env[name];
  if (value === undefined) {
    if (defaultValue !== undefined) return defaultValue;
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}