import 'dotenv/config';
import express, { Application, Request, Response } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import DatabaseService from './services/database.js';
import RedisService from './services/redis.js';
import EmailService from './services/email.js';
import WebSocketService from './services/websocket.js';
import AnalyticsService from './services/analytics.js';

// Routes
import waitlistRoutes from './routes/waitlist.js';
import analyticsRoutes from './routes/analytics.js';

// Middleware
import rateLimiter from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler, timeoutHandler } from './middleware/errorHandler.js';
import { getEnvironmentVariable, isDevelopment } from './utils/helpers.js';
import { ApiResponse } from './types/index.js';

class Server {
  private app: Application;
  private server: any;
  private port: number;
  private database: DatabaseService;
  private redis: RedisService;
  private emailService: EmailService;
  private websocketService: WebSocketService;
  private analyticsService: AnalyticsService;

  constructor() {
    this.app = express();
    this.port = parseInt(getEnvironmentVariable('PORT', '3001'));
    
    // Initialize services
    this.database = DatabaseService.getInstance();
    this.redis = RedisService.getInstance();
    this.emailService = EmailService.getInstance();
    this.websocketService = WebSocketService.getInstance();
    this.analyticsService = AnalyticsService.getInstance();

    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'", "ws:", "wss:"]
        }
      }
    }));

    // CORS configuration
    this.app.use(cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Api-Key']
    }));

    // Compression
    this.app.use(compression());

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Request timeout
    this.app.use(timeoutHandler(30000));

    // Trust proxy (for accurate IP addresses)
    this.app.set('trust proxy', 1);

    // Global rate limiting
    this.app.use(rateLimiter.apiLimiter());

    // Request logging in development
    if (isDevelopment()) {
      this.app.use((req, res, next) => {
        console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
        next();
      });
    }
  }

  private initializeRoutes(): void {
    // Health check endpoint
    this.app.get('/health', async (req: Request, res: Response) => {
      const healthStatus = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        services: {
          database: await this.database.healthCheck(),
          redis: await this.redis.healthCheck(),
          email: await this.emailService.verifyTransporter()
        }
      };

      const allServicesHealthy = Object.values(healthStatus.services).every(status => status);
      const statusCode = allServicesHealthy ? 200 : 503;

      res.status(statusCode).json(healthStatus);
    });

    // API info endpoint
    this.app.get('/', (req: Request, res: Response) => {
      const response: ApiResponse = {
        success: true,
        data: {
          name: 'NovaGent AI OS Waitlist API',
          version: '1.0.0',
          description: 'Backend API for the NovaGent AI OS waitlist system',
          endpoints: {
            waitlist: '/api/waitlist',
            analytics: '/api/analytics',
            health: '/health'
          }
        }
      };
      res.json(response);
    });

    // API routes
    this.app.use('/api/waitlist', waitlistRoutes);
    this.app.use('/api/analytics', analyticsRoutes);

    // WebSocket connection info
    this.app.get('/api/websocket/stats', (req: Request, res: Response) => {
      const stats = this.websocketService.getConnectionStats();
      const response: ApiResponse = {
        success: true,
        data: stats
      };
      res.json(response);
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);

    // Global error handler
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Connect to services
      await this.connectServices();

      // Create HTTP server
      this.server = createServer(this.app);

      // Initialize WebSocket
      this.websocketService.initialize(this.server);

      // Start server
      this.server.listen(this.port, () => {
        console.log(`🚀 NovaGent Waitlist API server running on port ${this.port}`);
        console.log(`📊 Health check: http://localhost:${this.port}/health`);
        console.log(`🌐 WebSocket server: ws://localhost:${this.port}`);
        
        if (isDevelopment()) {
          console.log(`🔧 Development mode: API docs at http://localhost:${this.port}/`);
        }
      });

      // Graceful shutdown handling
      this.setupGracefulShutdown();

    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  private async connectServices(): Promise<void> {
    console.log('🔄 Connecting to services...');

    try {
      // Connect to database
      await this.database.connect();

      // Connect to Redis
      await this.redis.connect();

      // Verify email service
      const emailWorking = await this.emailService.verifyTransporter();
      if (!emailWorking) {
        console.warn('⚠️  Email service verification failed - emails may not work');
      }

      console.log('✅ All services connected successfully');
    } catch (error) {
      console.error('❌ Service connection failed:', error);
      throw error;
    }
  }

  private setupGracefulShutdown(): void {
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n🔄 Received ${signal}, starting graceful shutdown...`);

      try {
        // Close HTTP server
        if (this.server) {
          await new Promise<void>((resolve, reject) => {
            this.server.close((err: any) => {
              if (err) reject(err);
              else resolve();
            });
          });
          console.log('✅ HTTP server closed');
        }

        // Close WebSocket server
        await this.websocketService.close();

        // Disconnect from services
        await this.redis.disconnect();
        await this.database.disconnect();

        console.log('✅ Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    };

    // Handle different termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      gracefulShutdown('UNHANDLED_REJECTION');
    });
  }

  // Public methods for testing
  public getApp(): Application {
    return this.app;
  }

  public async stop(): Promise<void> {
    if (this.server) {
      await new Promise<void>((resolve, reject) => {
        this.server.close((err: any) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
  }
}

// Start server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = new Server();
  server.start().catch((error) => {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  });
}

export default Server;