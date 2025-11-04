import { PrismaClient, WaitlistStatus, Priority } from '@prisma/client';
import { generateReferralCode, calculateCompletionScore } from '../utils/helpers.js';

const prisma = new PrismaClient();

const sampleIndustries = [
  'Technology',
  'Healthcare',
  'Finance',
  'Education',
  'E-commerce',
  'Manufacturing',
  'Marketing',
  'Consulting',
  'Real Estate',
  'Media'
];

const sampleCompanySizes = [
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1000+'
];

const sampleUseCases = [
  'Automating customer support workflows',
  'Streamlining business process management',
  'Enhancing team productivity and collaboration',
  'Managing complex data analysis tasks',
  'Automating repetitive administrative work',
  'Improving project management efficiency',
  'Optimizing sales and marketing processes',
  'Enhancing customer relationship management',
  'Streamlining content creation workflows',
  'Automating financial reporting and analysis'
];

const sampleFirstNames = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn',
  'Sam', 'Blake', 'Drew', 'Sage', 'River', 'Rowan', 'Phoenix', 'Skylar',
  'Cameron', 'Dakota', 'Emerson', 'Finley', 'Harper', 'Hayden', 'Jamie',
  'Kennedy', 'Lane', 'Logan', 'Marlowe', 'Parker', 'Reese', 'Tatum'
];

const sampleLastNames = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller',
  'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez',
  'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark',
  'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King'
];

const sampleCompanies = [
  'TechFlow Inc', 'DataSync Solutions', 'CloudBridge Corp', 'NextGen Analytics',
  'AutoFlow Systems', 'SmartBiz Tools', 'ProcessPro Ltd', 'EfficiencyFirst',
  'InnovateNow', 'StreamlineHub', 'OptimizeTech', 'WorkflowMaster',
  'BusinessBoost', 'ProductivityPlus', 'ScaleUp Solutions', 'GrowthEngine',
  'AgileWorks', 'FastTrack Corp', 'SynergySoft', 'PeakPerformance'
];

const sampleJobTitles = [
  'CEO', 'CTO', 'VP of Engineering', 'Product Manager', 'Engineering Manager',
  'Software Engineer', 'Data Scientist', 'Operations Manager', 'Marketing Director',
  'Sales Manager', 'Business Analyst', 'Project Manager', 'UX Designer',
  'DevOps Engineer', 'Quality Assurance Lead', 'Customer Success Manager',
  'Finance Director', 'HR Manager', 'Consultant', 'Founder'
];

function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomEmail(firstName: string, lastName: string, company: string): string {
  const domain = company.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 10) + '.com';
  
  const localPart = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
  return `${localPart}@${domain}`;
}

function shouldHaveField(probability: number): boolean {
  return Math.random() < probability;
}

async function createSampleWaitlistEntries(count: number): Promise<void> {
  console.log(`Creating ${count} sample waitlist entries...`);

  const entries = [];
  
  for (let i = 0; i < count; i++) {
    const firstName = getRandomItem(sampleFirstNames);
    const lastName = getRandomItem(sampleLastNames);
    const company = getRandomItem(sampleCompanies);
    const email = getRandomEmail(firstName, lastName, company);

    // Simulate realistic profile completion rates
    const hasBasicInfo = Math.random() < 0.9; // 90% have basic info
    const hasDetailedInfo = Math.random() < 0.6; // 60% have detailed info
    const hasContactInfo = Math.random() < 0.4; // 40% have contact info

    const entryData = {
      email,
      firstName: hasBasicInfo ? firstName : undefined,
      lastName: hasBasicInfo ? lastName : undefined,
      company: hasBasicInfo ? company : undefined,
      jobTitle: hasBasicInfo ? getRandomItem(sampleJobTitles) : undefined,
      industry: hasDetailedInfo ? getRandomItem(sampleIndustries) : undefined,
      companySize: hasDetailedInfo ? getRandomItem(sampleCompanySizes) : undefined,
      useCase: hasDetailedInfo ? getRandomItem(sampleUseCases) : undefined,
      phoneNumber: hasContactInfo ? `+1${Math.floor(Math.random() * 9000000000 + 1000000000)}` : undefined,
      linkedinUrl: hasContactInfo && shouldHaveField(0.7) ? 
        `https://linkedin.com/in/${firstName.toLowerCase()}-${lastName.toLowerCase()}` : undefined,
      websiteUrl: hasContactInfo && shouldHaveField(0.3) ? 
        `https://www.${company.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 10)}.com` : undefined,
      
      referralCode: generateReferralCode(),
      emailVerified: Math.random() < 0.8, // 80% verified
      
      // UTM data (simulate different sources)
      source: getRandomItem(['organic', 'referral', 'social', 'email', 'ads']),
      utmSource: shouldHaveField(0.3) ? getRandomItem(['google', 'twitter', 'linkedin', 'facebook']) : undefined,
      utmMedium: shouldHaveField(0.3) ? getRandomItem(['social', 'email', 'cpc', 'organic']) : undefined,
      utmCampaign: shouldHaveField(0.2) ? getRandomItem(['launch', 'beta', 'early-access']) : undefined,
      
      // Geographic data
      country: getRandomItem(['US', 'CA', 'GB', 'DE', 'FR', 'AU', 'JP', 'SG']),
      region: getRandomItem(['California', 'New York', 'Texas', 'London', 'Toronto', 'Sydney']),
      city: getRandomItem(['San Francisco', 'New York', 'Austin', 'London', 'Toronto', 'Sydney']),
      
      // Random creation time within last 30 days
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
    };

    // Calculate completion score
    entryData.completionScore = calculateCompletionScore(entryData);
    entryData.profileComplete = entryData.completionScore >= 80;

    entries.push(entryData);
  }

  // Insert entries in batches
  const batchSize = 100;
  for (let i = 0; i < entries.length; i += batchSize) {
    const batch = entries.slice(i, i + batchSize);
    await prisma.waitlistEntry.createMany({
      data: batch,
      skipDuplicates: true
    });
    console.log(`Created batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(entries.length / batchSize)}`);
  }
}

async function createReferralRelationships(): Promise<void> {
  console.log('Creating referral relationships...');

  const entries = await prisma.waitlistEntry.findMany({
    select: { id: true, referralCode: true, email: true }
  });

  // Create some referral relationships
  const referralUpdates = [];
  
  for (let i = 0; i < Math.min(50, entries.length / 4); i++) {
    const referrer = getRandomItem(entries);
    const referred = getRandomItem(entries);
    
    if (referrer.id !== referred.id && !referred.referralCode) {
      referralUpdates.push({
        referredId: referred.id,
        referrerId: referrer.id,
        referralCode: referrer.referralCode
      });
    }
  }

  // Update referred entries
  for (const update of referralUpdates) {
    await prisma.waitlistEntry.update({
      where: { id: update.referredId },
      data: { 
        referredBy: update.referralCode,
        bonusPositions: 1 // Referred users get 1 bonus position
      }
    });

    await prisma.waitlistEntry.update({
      where: { id: update.referrerId },
      data: { 
        referralCount: { increment: 1 },
        bonusPositions: { increment: 2 } // Referrers get 2 bonus positions
      }
    });
  }

  console.log(`Created ${referralUpdates.length} referral relationships`);
}

async function createSampleActivities(): Promise<void> {
  console.log('Creating sample activities...');

  const entries = await prisma.waitlistEntry.findMany({
    select: { id: true }
  });

  const activities = [];

  for (const entry of entries) {
    // Signup activity for all
    activities.push({
      waitlistEntryId: entry.id,
      type: 'SIGNUP',
      description: 'User signed up for waitlist',
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
    });

    // Random additional activities
    if (Math.random() < 0.8) { // 80% verified email
      activities.push({
        waitlistEntryId: entry.id,
        type: 'EMAIL_VERIFIED',
        description: 'Email address verified',
        createdAt: new Date(Date.now() - Math.random() * 29 * 24 * 60 * 60 * 1000)
      });
    }

    if (Math.random() < 0.4) { // 40% updated profile
      activities.push({
        waitlistEntryId: entry.id,
        type: 'PROFILE_UPDATED',
        description: 'Profile information updated',
        createdAt: new Date(Date.now() - Math.random() * 20 * 24 * 60 * 60 * 1000)
      });
    }

    if (Math.random() < 0.2) { // 20% made referrals
      activities.push({
        waitlistEntryId: entry.id,
        type: 'REFERRAL_MADE',
        description: 'Referred a new user',
        createdAt: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000)
      });
    }
  }

  // Insert activities in batches
  const batchSize = 500;
  for (let i = 0; i < activities.length; i += batchSize) {
    const batch = activities.slice(i, i + batchSize);
    await prisma.activity.createMany({
      data: batch
    });
  }

  console.log(`Created ${activities.length} activity records`);
}

async function createSampleAnalytics(): Promise<void> {
  console.log('Creating sample analytics data...');

  const metrics = [
    'signup_success',
    'email_verified',
    'profile_updated',
    'referral_made',
    'position_checked',
    'stats_viewed'
  ];

  const analytics = [];

  // Create daily metrics for the last 30 days
  for (let day = 0; day < 30; day++) {
    const date = new Date(Date.now() - day * 24 * 60 * 60 * 1000);
    
    for (const metric of metrics) {
      const baseValue = metric === 'signup_success' ? 20 : 
                       metric === 'email_verified' ? 15 :
                       metric === 'profile_updated' ? 8 :
                       metric === 'referral_made' ? 3 :
                       metric === 'position_checked' ? 50 :
                       metric === 'stats_viewed' ? 100 : 5;
      
      const variance = Math.random() * 0.8 + 0.6; // 60% to 140% of base
      const value = Math.max(1, Math.floor(baseValue * variance));

      analytics.push({
        metric,
        value,
        dimensions: {
          date: date.toISOString().split('T')[0],
          dayOfWeek: date.getDay(),
          isWeekend: date.getDay() === 0 || date.getDay() === 6
        },
        timestamp: date
      });
    }
  }

  await prisma.analytics.createMany({
    data: analytics
  });

  console.log(`Created ${analytics.length} analytics records`);
}

async function createConfigurations(): Promise<void> {
  console.log('Creating default configurations...');

  const configs = [
    {
      key: 'invite_rate',
      value: '50',
      description: 'Number of invites to send per week'
    },
    {
      key: 'referral_bonus',
      value: '2',
      description: 'Bonus positions for successful referrals'
    },
    {
      key: 'verification_bonus',
      value: '1',
      description: 'Bonus positions for email verification'
    },
    {
      key: 'completion_threshold',
      value: '80',
      description: 'Profile completion score threshold for priority'
    },
    {
      key: 'maintenance_mode',
      value: 'false',
      description: 'Enable maintenance mode'
    }
  ];

  await prisma.configuration.createMany({
    data: configs,
    skipDuplicates: true
  });

  console.log(`Created ${configs.length} configuration records`);
}

async function main(): Promise<void> {
  console.log('🌱 Starting database seeding...');

  try {
    // Create sample waitlist entries
    await createSampleWaitlistEntries(500);

    // Create referral relationships
    await createReferralRelationships();

    // Create sample activities
    await createSampleActivities();

    // Create sample analytics data
    await createSampleAnalytics();

    // Create default configurations
    await createConfigurations();

    console.log('✅ Database seeding completed successfully!');

    // Print some statistics
    const stats = await prisma.waitlistEntry.aggregate({
      _count: true,
      _avg: {
        completionScore: true
      }
    });

    const verifiedCount = await prisma.waitlistEntry.count({
      where: { emailVerified: true }
    });

    const referralCount = await prisma.waitlistEntry.aggregate({
      _sum: {
        referralCount: true
      }
    });

    console.log('\n📊 Seeding Statistics:');
    console.log(`Total entries: ${stats._count}`);
    console.log(`Verified entries: ${verifiedCount} (${Math.round(verifiedCount / stats._count * 100)}%)`);
    console.log(`Average completion score: ${Math.round(stats._avg.completionScore || 0)}%`);
    console.log(`Total referrals: ${referralCount._sum.referralCount || 0}`);

  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});