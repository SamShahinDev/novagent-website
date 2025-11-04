import nodemailer, { Transporter } from 'nodemailer';
import { WaitlistEntry, EmailType, EmailStatus } from '@prisma/client';
import DatabaseService from './database.js';
import { EmailTemplate, EmailConfig } from '../types/index.js';

class EmailService {
  private static instance: EmailService;
  private transporter: Transporter;
  private config: EmailConfig;
  private prisma = DatabaseService.getInstance().prisma;

  private constructor() {
    this.config = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || ''
      },
      from: {
        name: process.env.FROM_NAME || 'NovaGent AI',
        address: process.env.FROM_EMAIL || 'noreply@novagent.ai'
      }
    };

    this.transporter = nodemailer.createTransporter({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth: this.config.auth
    });
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  public async sendVerificationEmail(entry: WaitlistEntry): Promise<void> {
    const token = await this.generateVerificationToken(entry.id);
    const verificationUrl = `${process.env.FRONTEND_URL}/verify?token=${token}`;

    const template = this.getVerificationTemplate(entry, verificationUrl);
    
    await this.sendEmail(entry.id, entry.email, template, EmailType.VERIFICATION);
  }

  public async sendWelcomeEmail(entry: WaitlistEntry): Promise<void> {
    const template = this.getWelcomeTemplate(entry);
    await this.sendEmail(entry.id, entry.email, template, EmailType.WELCOME);
  }

  public async sendPositionUpdateEmail(entry: WaitlistEntry, newPosition: number, oldPosition: number): Promise<void> {
    const template = this.getPositionUpdateTemplate(entry, newPosition, oldPosition);
    await this.sendEmail(entry.id, entry.email, template, EmailType.POSITION_UPDATE);
  }

  public async sendReferralSuccessEmail(entry: WaitlistEntry, referredEmail: string): Promise<void> {
    const template = this.getReferralSuccessTemplate(entry, referredEmail);
    await this.sendEmail(entry.id, entry.email, template, EmailType.REFERRAL_SUCCESS);
  }

  public async sendEarlyAccessInvitation(entry: WaitlistEntry): Promise<void> {
    const inviteUrl = `${process.env.FRONTEND_URL}/early-access?code=${entry.referralCode}`;
    const template = this.getEarlyAccessTemplate(entry, inviteUrl);
    await this.sendEmail(entry.id, entry.email, template, EmailType.EARLY_ACCESS_INVITATION);
  }

  public async sendWeeklyUpdate(entry: WaitlistEntry, stats: any): Promise<void> {
    const template = this.getWeeklyUpdateTemplate(entry, stats);
    await this.sendEmail(entry.id, entry.email, template, EmailType.WEEKLY_UPDATE);
  }

  private async sendEmail(
    waitlistEntryId: string,
    to: string,
    template: EmailTemplate,
    type: EmailType
  ): Promise<void> {
    try {
      // Create email log entry
      const emailLog = await this.prisma.emailLog.create({
        data: {
          waitlistEntryId,
          type,
          subject: template.subject,
          status: EmailStatus.PENDING
        }
      });

      // Send email
      const info = await this.transporter.sendMail({
        from: `${this.config.from.name} <${this.config.from.address}>`,
        to,
        subject: template.subject,
        html: template.html,
        text: template.text,
        headers: {
          'X-Email-Log-Id': emailLog.id
        }
      });

      // Update log entry
      await this.prisma.emailLog.update({
        where: { id: emailLog.id },
        data: {
          status: EmailStatus.SENT,
          sentAt: new Date()
        }
      });

      console.log(`✅ Email sent to ${to}: ${info.messageId}`);
    } catch (error) {
      console.error(`❌ Failed to send email to ${to}:`, error);
      
      // Update log entry with error
      await this.prisma.emailLog.updateMany({
        where: {
          waitlistEntryId,
          type,
          status: EmailStatus.PENDING
        },
        data: {
          status: EmailStatus.FAILED,
          errorMessage: error instanceof Error ? error.message : 'Unknown error'
        }
      });

      throw error;
    }
  }

  private async generateVerificationToken(entryId: string): Promise<string> {
    const token = Math.random().toString(36).substring(2, 15) + 
                  Math.random().toString(36).substring(2, 15);

    await this.prisma.waitlistEntry.update({
      where: { id: entryId },
      data: { emailToken: token }
    });

    return token;
  }

  private getVerificationTemplate(entry: WaitlistEntry, verificationUrl: string): EmailTemplate {
    const firstName = entry.firstName || 'there';
    
    return {
      subject: 'Verify your email for NovaGent AI OS',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your Email - NovaGent AI</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td align="center" style="padding: 40px 0;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                  <tr>
                    <td style="padding: 40px;">
                      <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #1a202c; margin: 0; font-size: 28px; font-weight: 600;">NovaGent AI</h1>
                        <p style="color: #718096; margin: 5px 0 0 0; font-size: 16px;">The Future of AI Operating Systems</p>
                      </div>
                      
                      <h2 style="color: #2d3748; margin: 0 0 20px 0; font-size: 24px;">Hi ${firstName}!</h2>
                      
                      <p style="color: #4a5568; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                        Welcome to the NovaGent AI OS waitlist! We're excited to have you join our community of forward-thinking professionals.
                      </p>
                      
                      <p style="color: #4a5568; margin: 0 0 30px 0; font-size: 16px; line-height: 1.5;">
                        To complete your registration and secure your spot, please verify your email address by clicking the button below:
                      </p>
                      
                      <div style="text-align: center; margin: 30px 0;">
                        <a href="${verificationUrl}" style="display: inline-block; background-color: #667eea; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: 600; font-size: 16px;">
                          Verify Email Address
                        </a>
                      </div>
                      
                      <p style="color: #718096; margin: 30px 0 0 0; font-size: 14px; line-height: 1.4;">
                        If the button doesn't work, copy and paste this link into your browser:<br>
                        <a href="${verificationUrl}" style="color: #667eea; word-break: break-all;">${verificationUrl}</a>
                      </p>
                      
                      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                        <p style="color: #718096; margin: 0; font-size: 14px;">
                          Best regards,<br>
                          The NovaGent AI Team
                        </p>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
      text: `
        Hi ${firstName}!
        
        Welcome to the NovaGent AI OS waitlist! We're excited to have you join our community of forward-thinking professionals.
        
        To complete your registration and secure your spot, please verify your email address by clicking this link:
        ${verificationUrl}
        
        Best regards,
        The NovaGent AI Team
      `
    };
  }

  private getWelcomeTemplate(entry: WaitlistEntry): EmailTemplate {
    const firstName = entry.firstName || 'there';
    const position = Math.max(1, entry.queuePosition - entry.bonusPositions);
    const shareUrl = `${process.env.FRONTEND_URL}?ref=${entry.referralCode}`;

    return {
      subject: `Welcome to NovaGent AI - You're #${position} in line!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to NovaGent AI</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td align="center" style="padding: 40px 0;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                  <tr>
                    <td style="padding: 40px;">
                      <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #1a202c; margin: 0; font-size: 28px; font-weight: 600;">🎉 Welcome to NovaGent AI!</h1>
                      </div>
                      
                      <h2 style="color: #2d3748; margin: 0 0 20px 0; font-size: 24px;">Hi ${firstName}!</h2>
                      
                      <p style="color: #4a5568; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                        Your email has been verified and you're officially on the NovaGent AI OS waitlist!
                      </p>
                      
                      <div style="background-color: #f7fafc; border-left: 4px solid #667eea; padding: 20px; margin: 20px 0; border-radius: 0 6px 6px 0;">
                        <p style="color: #2d3748; margin: 0; font-size: 18px; font-weight: 600;">
                          Your current position: <span style="color: #667eea;">#${position}</span>
                        </p>
                      </div>
                      
                      <h3 style="color: #2d3748; margin: 30px 0 15px 0; font-size: 20px;">🚀 Move Up Faster</h3>
                      <p style="color: #4a5568; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                        Share NovaGent AI with your network and jump ahead in line! For every person who joins using your referral code, you both move up 2 positions.
                      </p>
                      
                      <div style="background-color: #edf2f7; padding: 15px; border-radius: 6px; margin: 20px 0;">
                        <p style="color: #2d3748; margin: 0; font-size: 14px;">
                          Your referral code: <strong style="color: #667eea;">${entry.referralCode}</strong>
                        </p>
                      </div>
                      
                      <div style="text-align: center; margin: 30px 0;">
                        <a href="${shareUrl}" style="display: inline-block; background-color: #48bb78; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: 600; font-size: 16px;">
                          Share with Friends
                        </a>
                      </div>
                      
                      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                        <p style="color: #718096; margin: 0; font-size: 14px;">
                          We'll keep you updated on your position and notify you when it's your turn for early access.
                        </p>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
      text: `
        Hi ${firstName}!
        
        🎉 Welcome to NovaGent AI! Your email has been verified and you're officially on the waitlist!
        
        Your current position: #${position}
        
        🚀 Move Up Faster:
        Share NovaGent AI with your network and jump ahead in line! For every person who joins using your referral code, you both move up 2 positions.
        
        Your referral code: ${entry.referralCode}
        Share link: ${shareUrl}
        
        We'll keep you updated on your position and notify you when it's your turn for early access.
        
        The NovaGent AI Team
      `
    };
  }

  private getPositionUpdateTemplate(entry: WaitlistEntry, newPosition: number, oldPosition: number): EmailTemplate {
    const firstName = entry.firstName || 'there';
    const positionChange = oldPosition - newPosition;
    const isMovingUp = positionChange > 0;

    return {
      subject: `Position Update: You're now #${newPosition}${isMovingUp ? ' 🎉' : ''}`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: Arial, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px;">
            <h1 style="color: #1a202c;">Hi ${firstName}!</h1>
            
            <p>We have an update on your waitlist position:</p>
            
            <div style="background-color: ${isMovingUp ? '#f0fff4' : '#fff5f5'}; border-left: 4px solid ${isMovingUp ? '#48bb78' : '#f56565'}; padding: 20px; margin: 20px 0;">
              <p style="font-size: 18px; font-weight: 600; margin: 0;">
                ${isMovingUp ? '🎉' : '📍'} Your new position: #${newPosition}
              </p>
              <p style="margin: 5px 0 0 0; color: #666;">
                ${isMovingUp ? `You moved up ${positionChange} positions!` : 'Your position has been updated.'}
              </p>
            </div>
            
            ${isMovingUp ? `
              <p>Great news! You're getting closer to early access. Keep sharing your referral link to move up even faster!</p>
            ` : ''}
            
            <p>Thanks for your patience,<br>The NovaGent AI Team</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Hi ${firstName}!
        
        We have an update on your waitlist position:
        
        ${isMovingUp ? '🎉' : '📍'} Your new position: #${newPosition}
        ${isMovingUp ? `You moved up ${positionChange} positions!` : 'Your position has been updated.'}
        
        ${isMovingUp ? `Great news! You're getting closer to early access. Keep sharing your referral link to move up even faster!` : ''}
        
        Thanks for your patience,
        The NovaGent AI Team
      `
    };
  }

  private getReferralSuccessTemplate(entry: WaitlistEntry, referredEmail: string): EmailTemplate {
    const firstName = entry.firstName || 'there';
    const maskedEmail = this.maskEmail(referredEmail);

    return {
      subject: '🎉 Referral Success - You both moved up!',
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: Arial, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px;">
            <h1 style="color: #1a202c;">🎉 Great news, ${firstName}!</h1>
            
            <p>Someone just joined the NovaGent AI waitlist using your referral code!</p>
            
            <div style="background-color: #f0fff4; border-left: 4px solid #48bb78; padding: 20px; margin: 20px 0;">
              <p><strong>Referred user:</strong> ${maskedEmail}</p>
              <p><strong>Reward:</strong> You both moved up 2 positions!</p>
            </div>
            
            <p>Keep sharing to help more people discover NovaGent AI and continue moving up in the queue!</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL}?ref=${entry.referralCode}" style="display: inline-block; background-color: #48bb78; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: 600;">
                Share Again
              </a>
            </div>
            
            <p>Thanks for spreading the word!<br>The NovaGent AI Team</p>
          </div>
        </body>
        </html>
      `,
      text: `
        🎉 Great news, ${firstName}!
        
        Someone just joined the NovaGent AI waitlist using your referral code!
        
        Referred user: ${maskedEmail}
        Reward: You both moved up 2 positions!
        
        Keep sharing to help more people discover NovaGent AI and continue moving up in the queue!
        
        Share link: ${process.env.FRONTEND_URL}?ref=${entry.referralCode}
        
        Thanks for spreading the word!
        The NovaGent AI Team
      `
    };
  }

  private getEarlyAccessTemplate(entry: WaitlistEntry, inviteUrl: string): EmailTemplate {
    const firstName = entry.firstName || 'there';

    return {
      subject: '🚀 You\'re Invited! Early Access to NovaGent AI OS',
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: Arial, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px;">
            <h1 style="color: #1a202c;">🚀 Congratulations, ${firstName}!</h1>
            
            <p style="font-size: 18px; color: #2d3748;">
              You've been selected for <strong>early access</strong> to NovaGent AI OS!
            </p>
            
            <div style="background-color: #edf2f7; padding: 30px; border-radius: 8px; margin: 30px 0; text-align: center;">
              <h2 style="color: #667eea; margin: 0 0 20px 0;">Your exclusive invitation is ready</h2>
              <a href="${inviteUrl}" style="display: inline-block; background-color: #667eea; color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 18px;">
                Access NovaGent AI Now
              </a>
            </div>
            
            <p>This invitation is exclusive to you. Please use it within the next 48 hours to secure your access.</p>
            
            <p>Welcome to the future of AI operating systems!</p>
            
            <p>Best regards,<br>The NovaGent AI Team</p>
          </div>
        </body>
        </html>
      `,
      text: `
        🚀 Congratulations, ${firstName}!
        
        You've been selected for early access to NovaGent AI OS!
        
        Your exclusive invitation is ready. Access it here: ${inviteUrl}
        
        This invitation is exclusive to you. Please use it within the next 48 hours to secure your access.
        
        Welcome to the future of AI operating systems!
        
        Best regards,
        The NovaGent AI Team
      `
    };
  }

  private getWeeklyUpdateTemplate(entry: WaitlistEntry, stats: any): EmailTemplate {
    const firstName = entry.firstName || 'there';
    const position = Math.max(1, entry.queuePosition - entry.bonusPositions);

    return {
      subject: `Weekly Update: Position #${position} | NovaGent AI Community Grows`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: Arial, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px;">
            <h1 style="color: #1a202c;">Weekly Update</h1>
            
            <p>Hi ${firstName},</p>
            
            <p>Here's your weekly NovaGent AI waitlist update:</p>
            
            <div style="background-color: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin: 0 0 15px 0; color: #2d3748;">Your Stats</h3>
              <p><strong>Current Position:</strong> #${position}</p>
              <p><strong>Referrals Made:</strong> ${entry.referralCount}</p>
              <p><strong>Bonus Positions:</strong> ${entry.bonusPositions}</p>
            </div>
            
            <div style="background-color: #edf2f7; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin: 0 0 15px 0; color: #2d3748;">Community Growth</h3>
              <p><strong>Total Signups:</strong> ${stats.totalSignups.toLocaleString()}</p>
              <p><strong>This Week:</strong> ${stats.weeklySignups.toLocaleString()} new members</p>
            </div>
            
            <p>Keep sharing your referral link to move up faster!</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL}?ref=${entry.referralCode}" style="display: inline-block; background-color: #667eea; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: 600;">
                Share Your Link
              </a>
            </div>
            
            <p>Thanks for being part of our community!<br>The NovaGent AI Team</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Weekly Update
        
        Hi ${firstName},
        
        Here's your weekly NovaGent AI waitlist update:
        
        Your Stats:
        - Current Position: #${position}
        - Referrals Made: ${entry.referralCount}
        - Bonus Positions: ${entry.bonusPositions}
        
        Community Growth:
        - Total Signups: ${stats.totalSignups.toLocaleString()}
        - This Week: ${stats.weeklySignups.toLocaleString()} new members
        
        Keep sharing your referral link to move up faster!
        Share link: ${process.env.FRONTEND_URL}?ref=${entry.referralCode}
        
        Thanks for being part of our community!
        The NovaGent AI Team
      `
    };
  }

  private maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 3) return email;
    const maskedLocal = localPart.substring(0, 2) + '***' + localPart.slice(-1);
    return `${maskedLocal}@${domain}`;
  }

  public async verifyTransporter(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('✅ Email transporter verified');
      return true;
    } catch (error) {
      console.error('❌ Email transporter verification failed:', error);
      return false;
    }
  }
}

export default EmailService;