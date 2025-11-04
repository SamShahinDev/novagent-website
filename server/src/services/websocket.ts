import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import RedisService from './redis.js';
import { verifyJWT, getEnvironmentVariable } from '../utils/helpers.js';
import { RealtimeEvent, SignupEvent, StatsUpdateEvent } from '../types/index.js';

class WebSocketService {
  private static instance: WebSocketService;
  private io: SocketIOServer | null = null;
  private redis = RedisService.getInstance();
  private connectedUsers = new Map<string, Socket>();

  private constructor() {}

  public static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService();
    }
    return WebSocketService.instance;
  }

  public initialize(server: HTTPServer): void {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true
      },
      transports: ['websocket', 'polling']
    });

    this.setupAuthentication();
    this.setupEventHandlers();
    this.subscribeToRedisEvents();

    console.log('✅ WebSocket server initialized');
  }

  private setupAuthentication(): void {
    if (!this.io) return;

    this.io.use((socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        
        if (!token) {
          // Allow anonymous connections for public data
          socket.data.user = null;
          return next();
        }

        const jwtSecret = getEnvironmentVariable('JWT_SECRET');
        const decoded = verifyJWT(token, jwtSecret);
        socket.data.user = decoded;
        
        next();
      } catch (error) {
        console.warn('WebSocket authentication failed:', error.message);
        // Allow connection but mark as unauthenticated
        socket.data.user = null;
        next();
      }
    });
  }

  private setupEventHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket: Socket) => {
      console.log(`WebSocket client connected: ${socket.id}`);

      // Store authenticated users
      if (socket.data.user?.id) {
        this.connectedUsers.set(socket.data.user.id, socket);
      }

      // Handle subscription to real-time stats
      socket.on('subscribe:stats', () => {
        socket.join('stats');
        console.log(`Client ${socket.id} subscribed to stats updates`);
      });

      // Handle subscription to position updates (authenticated users only)
      socket.on('subscribe:position', (data) => {
        if (!socket.data.user?.id) {
          socket.emit('error', { message: 'Authentication required for position updates' });
          return;
        }

        // Users can only subscribe to their own position updates
        if (socket.data.user.id !== data.userId && !socket.data.user.isAdmin) {
          socket.emit('error', { message: 'Cannot subscribe to another user\'s position updates' });
          return;
        }

        socket.join(`position:${data.userId}`);
        console.log(`Client ${socket.id} subscribed to position updates for user ${data.userId}`);
      });

      // Handle subscription to leaderboard updates
      socket.on('subscribe:leaderboard', () => {
        socket.join('leaderboard');
        console.log(`Client ${socket.id} subscribed to leaderboard updates`);
      });

      // Handle custom event tracking
      socket.on('track', async (eventData) => {
        try {
          // Basic validation
          if (!eventData.event || typeof eventData.event !== 'string') {
            return;
          }

          // Add client metadata
          const trackingData = {
            ...eventData,
            socketId: socket.id,
            userId: socket.data.user?.id,
            timestamp: new Date()
          };

          // Emit to analytics system via Redis
          await this.redis.publish('analytics:track', trackingData);
        } catch (error) {
          console.error('Failed to track WebSocket event:', error);
        }
      });

      socket.on('disconnect', (reason) => {
        console.log(`WebSocket client disconnected: ${socket.id}, reason: ${reason}`);
        
        // Remove from connected users
        if (socket.data.user?.id) {
          this.connectedUsers.delete(socket.data.user.id);
        }
      });

      socket.on('error', (error) => {
        console.error(`WebSocket error for client ${socket.id}:`, error);
      });
    });
  }

  private subscribeToRedisEvents(): void {
    // Subscribe to waitlist events
    this.redis.subscribe('waitlist:signup', (message: SignupEvent) => {
      this.broadcastToRoom('stats', 'signup', message.data);
    });

    this.redis.subscribe('waitlist:stats_update', (message: StatsUpdateEvent) => {
      this.broadcastToRoom('stats', 'stats_update', message.data);
    });

    this.redis.subscribe('waitlist:position_update', (message: any) => {
      this.broadcastToRoom(`position:${message.userId}`, 'position_update', message.data);
    });

    this.redis.subscribe('waitlist:referral', (message: any) => {
      this.broadcastToRoom('leaderboard', 'leaderboard_update', message.data);
      // Also notify the referrer
      if (message.referrerId) {
        this.sendToUser(message.referrerId, 'referral_success', message.data);
      }
    });

    this.redis.subscribe('analytics:realtime', (message: any) => {
      this.broadcastToRoom('stats', 'analytics_update', message.data);
    });
  }

  // Public methods for sending events

  public broadcastToRoom(room: string, event: string, data: any): void {
    if (!this.io) return;
    
    this.io.to(room).emit(event, {
      event,
      data,
      timestamp: new Date()
    });
  }

  public sendToUser(userId: string, event: string, data: any): void {
    const socket = this.connectedUsers.get(userId);
    if (socket) {
      socket.emit(event, {
        event,
        data,
        timestamp: new Date()
      });
    }
  }

  public broadcastToAll(event: string, data: any): void {
    if (!this.io) return;
    
    this.io.emit(event, {
      event,
      data,
      timestamp: new Date()
    });
  }

  // Utility methods

  public getConnectedUserCount(): number {
    return this.connectedUsers.size;
  }

  public getTotalConnections(): number {
    if (!this.io) return 0;
    return this.io.engine.clientsCount;
  }

  public getRoomSize(room: string): number {
    if (!this.io) return 0;
    const roomObj = this.io.sockets.adapter.rooms.get(room);
    return roomObj ? roomObj.size : 0;
  }

  public isUserConnected(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  // Admin methods

  public broadcastAnnouncement(message: string, type: 'info' | 'warning' | 'success' = 'info'): void {
    this.broadcastToAll('announcement', {
      message,
      type,
      timestamp: new Date()
    });
  }

  public sendMaintenanceNotice(scheduledTime: Date, duration: string): void {
    this.broadcastToAll('maintenance_notice', {
      scheduledTime,
      duration,
      timestamp: new Date()
    });
  }

  public getConnectionStats(): {
    totalConnections: number;
    authenticatedUsers: number;
    roomStats: Record<string, number>;
  } {
    const roomStats: Record<string, number> = {};
    
    if (this.io) {
      // Get room statistics
      const adapter = this.io.sockets.adapter;
      for (const [room, sockets] of adapter.rooms) {
        if (!sockets.has(room)) { // Exclude individual socket rooms
          roomStats[room] = sockets.size;
        }
      }
    }

    return {
      totalConnections: this.getTotalConnections(),
      authenticatedUsers: this.getConnectedUserCount(),
      roomStats
    };
  }

  // Cleanup
  public async close(): Promise<void> {
    if (this.io) {
      await new Promise<void>((resolve) => {
        this.io!.close(() => {
          console.log('🔌 WebSocket server closed');
          resolve();
        });
      });
    }
  }
}

export default WebSocketService;