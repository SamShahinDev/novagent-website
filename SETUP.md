# NovaGent AI OS Waitlist - Setup Guide

This guide will help you set up the complete NovaGent AI OS waitlist system with both frontend and backend.

## System Architecture

```
Frontend (React + Vite)  ←→  Backend API (Node.js + Express)
                              ↓
                              Database (PostgreSQL)
                              ↓
                              Cache (Redis)
                              ↓
                              Email (SMTP)
```

## Prerequisites

Ensure you have the following installed:

- **Node.js 18+** - [Download](https://nodejs.org/)
- **PostgreSQL 14+** - [Download](https://www.postgresql.org/download/)
- **Redis 6+** - [Download](https://redis.io/download)
- **Git** - [Download](https://git-scm.com/)

## Quick Setup (Development)

### 1. Install Dependencies

```bash
# Install frontend and backend dependencies
npm run full:install
```

### 2. Set Up Backend Environment

```bash
# Navigate to server directory
cd server

# Copy environment template
cp .env.example .env
```

Edit `server/.env` with your settings:

```env
# Database - Update with your PostgreSQL credentials
DATABASE_URL="postgresql://username:password@localhost:5432/novagent_waitlist?schema=public"

# Redis - Update if using non-default settings
REDIS_URL="redis://localhost:6379"

# Server Configuration
PORT=3001
NODE_ENV="development"
API_SECRET="your-super-secret-api-key-change-in-production"
JWT_SECRET="your-jwt-secret-key-change-in-production"

# Email Configuration (Required for email features)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"  # Use app password for Gmail
FROM_EMAIL="noreply@novagent.ai"
FROM_NAME="NovaGent AI"

# Frontend URL (for CORS)
FRONTEND_URL="http://localhost:5173"
```

### 3. Set Up Database

```bash
# Still in server directory
npx prisma generate
npx prisma db push
npx prisma db seed
```

### 4. Start Development Servers

```bash
# Go back to root directory
cd ..

# Start both frontend and backend
npm run full:dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## Manual Setup (Step by Step)

### 1. Frontend Setup

```bash
# Install frontend dependencies
npm install

# Start development server
npm run dev
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env file with your configuration

# Set up database
npx prisma generate
npx prisma db push
npx prisma db seed

# Start server
npm run dev
```

## Database Setup Details

### PostgreSQL Setup

1. **Install PostgreSQL** and create a database:
   ```sql
   CREATE DATABASE novagent_waitlist;
   CREATE USER novagent WITH PASSWORD 'your_password';
   GRANT ALL PRIVILEGES ON DATABASE novagent_waitlist TO novagent;
   ```

2. **Update connection string** in `server/.env`:
   ```env
   DATABASE_URL="postgresql://novagent:your_password@localhost:5432/novagent_waitlist?schema=public"
   ```

### Redis Setup

1. **Install and start Redis**:
   ```bash
   # macOS with Homebrew
   brew install redis
   brew services start redis
   
   # Ubuntu/Debian
   sudo apt install redis-server
   sudo systemctl start redis-server
   
   # Windows - Use Redis for Windows or Docker
   ```

2. **Test Redis connection**:
   ```bash
   redis-cli ping
   # Should return PONG
   ```

## Email Configuration

### Gmail Setup (Recommended for Development)

1. **Enable 2-Factor Authentication** on your Google account
2. **Generate an App Password**:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
3. **Update environment variables**:
   ```env
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="your-16-character-app-password"
   FROM_EMAIL="noreply@novagent.ai"
   FROM_NAME="NovaGent AI"
   ```

### Production Email Services

For production, consider using:
- **SendGrid** - High deliverability
- **AWS SES** - Cost-effective
- **Mailgun** - Developer-friendly
- **Postmark** - Transactional focused

## Verification & Testing

### 1. Health Check

Visit http://localhost:3001/health - should show all services as healthy:

```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": true,
    "redis": true,
    "email": true
  }
}
```

### 2. Test API Endpoints

```bash
# Test signup endpoint
curl -X POST http://localhost:3001/api/waitlist/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "firstName": "Test",
    "lastName": "User"
  }'

# Test stats endpoint
curl http://localhost:3001/api/waitlist/stats
```

### 3. Test Frontend Integration

1. Open http://localhost:5173
2. Fill out the waitlist form
3. Check if signup works
4. Verify real-time stats update

## Common Issues & Solutions

### Database Issues

**Issue**: `Error: P1001: Can't reach database server`
**Solution**: 
- Check if PostgreSQL is running
- Verify connection string in `.env`
- Ensure database exists

### Redis Issues

**Issue**: `Error: ECONNREFUSED`
**Solution**:
- Check if Redis is running: `redis-cli ping`
- Verify Redis URL in `.env`
- For macOS: `brew services start redis`

### Email Issues

**Issue**: Authentication failed
**Solution**:
- Use App Password for Gmail (not your regular password)
- Check SMTP settings
- Verify firewall doesn't block SMTP ports

### Port Conflicts

**Issue**: `Error: EADDRINUSE`
**Solution**:
- Change ports in `.env` (backend) or `vite.config.ts` (frontend)
- Kill existing processes: `lsof -ti:3001 | xargs kill -9`

## Development Workflow

### Daily Development

```bash
# Start everything
npm run full:dev

# Or start separately
npm run dev          # Frontend only
npm run server:dev   # Backend only
```

### Database Changes

```bash
cd server

# After changing schema.prisma
npx prisma generate
npx prisma db push

# Or create and run migrations
npx prisma migrate dev --name your-change-name
```

### Adding Sample Data

```bash
cd server
npm run db:seed
```

### Resetting Database

```bash
cd server
npm run db:reset  # This will delete all data!
npm run db:seed   # Add sample data back
```

## Production Deployment

### Environment Variables

Ensure these are set for production:

```env
NODE_ENV=production
DATABASE_URL="your-production-db-url"
REDIS_URL="your-production-redis-url"
JWT_SECRET="strong-random-secret"
API_SECRET="another-strong-secret"
FRONTEND_URL="https://your-domain.com"
```

### Build Commands

```bash
# Frontend
npm run build

# Backend
cd server
npm run build
npm run start
```

### Recommended Hosting

- **Frontend**: Vercel, Netlify, AWS S3 + CloudFront
- **Backend**: Railway, Heroku, AWS ECS, DigitalOcean
- **Database**: AWS RDS, Google Cloud SQL, PlanetScale
- **Redis**: Redis Cloud, AWS ElastiCache, Upstash

## Monitoring & Maintenance

### Logs

- **Backend logs**: Console output includes request/response details
- **Database logs**: Configure PostgreSQL logging as needed
- **Error tracking**: Consider adding Sentry or similar

### Health Monitoring

Set up monitoring for:
- API health endpoint: `/health`
- Database connectivity
- Redis connectivity
- Email service status

### Backup Strategy

- **Database**: Regular PostgreSQL backups
- **Environment**: Secure storage of `.env` files
- **Code**: Git repository with proper branching

## Support

If you encounter issues:

1. **Check the logs** for error details
2. **Verify services** are running (PostgreSQL, Redis)
3. **Test connectivity** using provided health endpoints
4. **Review configuration** in `.env` files

For additional help, check:
- Backend README: `server/README.md`
- API documentation at http://localhost:3001
- Database schema: `server/prisma/schema.prisma`

## Next Steps

After setup is complete:

1. **Customize the frontend** design and copy
2. **Configure email templates** in the backend
3. **Set up analytics tracking** (Google Analytics, etc.)
4. **Add monitoring** and alerting
5. **Plan your deployment** strategy
6. **Test the referral system** thoroughly
7. **Set up automated backups**

Happy building! 🚀