# NovaGent AI OS Waitlist Backend

A robust, scalable backend API for managing the NovaGent AI OS waitlist system with real-time analytics, referral tracking, and progressive profiling.

## Features

- **Waitlist Management**: Complete signup flow with email verification
- **Progressive Profiling**: Collect user data over time to improve targeting
- **Referral System**: Built-in referral tracking with position bonuses
- **Real-time Analytics**: Live metrics and user activity tracking
- **Queue Position Logic**: Dynamic positioning with bonus calculations
- **Email Notifications**: Automated email campaigns and updates
- **WebSocket Support**: Real-time updates for frontend integration
- **Admin Dashboard**: Comprehensive management and analytics tools
- **Rate Limiting**: Protect against abuse with Redis-backed rate limiting
- **Scalable Architecture**: Built for high-traffic scenarios

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Cache/Sessions**: Redis
- **Real-time**: Socket.io
- **Email**: Nodemailer
- **Validation**: Zod
- **Authentication**: JWT
- **Security**: Helmet, CORS, Rate Limiting

## Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- Redis 6+

### Installation

1. **Clone and navigate to server directory**:
   ```bash
   cd server
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/novagent_waitlist"
   REDIS_URL="redis://localhost:6379"
   PORT=3001
   JWT_SECRET="your-jwt-secret"
   SMTP_HOST="smtp.gmail.com"
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="your-app-password"
   FROM_EMAIL="noreply@novagent.ai"
   FRONTEND_URL="http://localhost:5173"
   ```

4. **Set up the database**:
   ```bash
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   ```

5. **Start development server**:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3001`

## API Endpoints

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/waitlist/signup` | Join the waitlist |
| POST | `/api/waitlist/verify-email` | Verify email address |
| GET | `/api/waitlist/stats` | Get public statistics |
| GET | `/api/waitlist/validate-referral/:code` | Validate referral code |
| GET | `/api/waitlist/leaderboard` | Get referral leaderboard |

### Protected Endpoints (Requires Authentication)

| Method | Endpoint | Description |
|--------|----------|-------------|
| PUT | `/api/waitlist/:id/profile` | Update user profile |
| GET | `/api/waitlist/:id/position` | Get queue position |
| GET | `/api/waitlist/:id/referrals` | Get referral stats |
| POST | `/api/waitlist/:id/resend-verification` | Resend verification email |
| DELETE | `/api/waitlist/:id` | Remove from waitlist |

### Admin Endpoints (Requires Admin Role)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/waitlist/export` | Export waitlist data |
| POST | `/api/waitlist/bulk-invite` | Send bulk invitations |
| GET | `/api/waitlist/search` | Search waitlist entries |
| GET | `/api/analytics/*` | Analytics endpoints |

### Real-time Events (WebSocket)

| Event | Description |
|-------|-------------|
| `signup` | New user joined waitlist |
| `stats_update` | Live statistics update |
| `position_update` | User position changed |
| `referral_success` | Referral bonus awarded |

## Database Schema

### Core Tables

- **waitlist_entries**: User data and waitlist positions
- **activities**: User activity tracking
- **email_logs**: Email delivery tracking  
- **analytics**: Metrics and events
- **configurations**: System settings

### Key Features

- **Progressive Profiling**: Collect data over multiple interactions
- **Referral Tracking**: Built-in referral codes and bonus system
- **Queue Management**: Dynamic positioning with bonus calculations
- **Analytics**: Comprehensive event and metric tracking

## Services Architecture

### Core Services

- **WaitlistService**: Manages signup, positioning, referrals
- **EmailService**: Handles all email communications
- **AnalyticsService**: Tracks events and generates insights
- **RedisService**: Caching and real-time features
- **WebSocketService**: Real-time client updates

### Data Flow

1. **Signup**: User submits form → Validation → Database → Email verification
2. **Position Updates**: Changes trigger → Queue recalculation → WebSocket broadcast
3. **Referrals**: Referral used → Both users updated → Notifications sent
4. **Analytics**: Events logged → Redis cache → Database → Dashboard updates

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `PORT` | Server port | `3001` |
| `JWT_SECRET` | JWT signing secret | Required |
| `SMTP_*` | Email configuration | Required for emails |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `RATE_LIMIT_*` | Rate limiting settings | See `.env.example` |

### Rate Limiting

Different endpoints have specific rate limits:
- Signup: 5 requests per 15 minutes per IP
- Email verification: 10 requests per hour per IP
- API calls: 100 requests per 15 minutes per IP
- Admin endpoints: 60 requests per minute per IP

## Development

### Scripts

```bash
# Development
npm run dev          # Start dev server with auto-reload
npm run build        # Build for production
npm run start        # Start production server

# Database
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema changes
npm run db:migrate   # Run migrations
npm run db:seed      # Seed with sample data
npm run db:reset     # Reset database
```

### Database Seeding

The seed script creates realistic sample data:
- 500 sample waitlist entries
- Referral relationships
- Activity history
- Analytics data
- System configurations

```bash
npm run db:seed
```

### Testing

```bash
npm test             # Run tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage
```

## Production Deployment

### Environment Setup

1. **Database**: Set up PostgreSQL with connection pooling
2. **Redis**: Configure Redis with persistence
3. **Email**: Set up SMTP service (SendGrid, etc.)
4. **Monitoring**: Add application monitoring (Sentry, etc.)

### Performance Considerations

- **Database Indexing**: Key indexes on email, position, status
- **Redis Caching**: Aggressive caching of frequently accessed data
- **Rate Limiting**: Protect against abuse and ensure fair usage
- **Connection Pooling**: Configure appropriate pool sizes
- **Monitoring**: Track key metrics and error rates

### Security

- **Input Validation**: All inputs validated with Zod schemas
- **Rate Limiting**: Multi-tier rate limiting strategy
- **CORS**: Restricted to allowed origins
- **Helmet**: Security headers enabled
- **JWT**: Secure token-based authentication
- **SQL Injection**: Protected via Prisma ORM

## Monitoring & Analytics

### Health Checks

- `GET /health`: Service health and status
- Database connectivity
- Redis connectivity  
- Email service status

### Metrics Tracked

- Signup rates and conversions
- Email verification rates
- Profile completion scores
- Referral performance
- Queue position changes
- User engagement patterns

### Real-time Dashboard

- Live signup counter
- Geographic distribution
- Industry breakdown
- Referral leaderboard
- Completion statistics

## API Documentation

### Example Requests

**Signup:**
```bash
curl -X POST http://localhost:3001/api/waitlist/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "company": "Example Corp",
    "jobTitle": "Software Engineer"
  }'
```

**Get Position:**
```bash
curl -X GET http://localhost:3001/api/waitlist/{id}/position \
  -H "Authorization: Bearer {jwt_token}"
```

**WebSocket Connection:**
```javascript
const socket = io('http://localhost:3001', {
  auth: { token: 'jwt_token_here' }
});

socket.on('signup', (data) => {
  console.log('New signup:', data);
});

socket.emit('subscribe:stats');
```

## Troubleshooting

### Common Issues

1. **Database Connection**: Check PostgreSQL is running and connection string is correct
2. **Redis Connection**: Ensure Redis is running and accessible
3. **Email Issues**: Verify SMTP credentials and settings
4. **Rate Limiting**: Check if hitting rate limits (see response headers)

### Logs

- Application logs include request/response details
- Error logs include stack traces in development
- Database query logs available in development mode

### Support

For issues and questions:
1. Check the logs for error details
2. Verify environment configuration
3. Test database and Redis connectivity
4. Review rate limiting headers

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Ensure all tests pass
6. Submit a pull request

## License

This project is proprietary software for NovaGent AI OS.