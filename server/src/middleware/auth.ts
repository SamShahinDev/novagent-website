import { Request, Response, NextFunction } from 'express';
import { verifyJWT, getEnvironmentVariable } from '../utils/helpers.js';
import { AuthRequest } from '../types/index.js';

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Access token required'
    });
    return;
  }

  try {
    const jwtSecret = getEnvironmentVariable('JWT_SECRET');
    const decoded = verifyJWT(token, jwtSecret);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    next();
    return;
  }

  try {
    const jwtSecret = getEnvironmentVariable('JWT_SECRET');
    const decoded = verifyJWT(token, jwtSecret);
    req.user = decoded;
  } catch (error) {
    // Token is invalid but we continue without authentication
    console.warn('Invalid token in optional auth:', error.message);
  }

  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user || !req.user.isAdmin) {
    res.status(403).json({
      success: false,
      error: 'Admin access required'
    });
    return;
  }
  next();
}

export function requireUser(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user || !req.user.id) {
    res.status(401).json({
      success: false,
      error: 'User authentication required'
    });
    return;
  }
  next();
}

// API Key authentication for webhooks and external integrations
export function authenticateApiKey(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-api-key'] as string;
  const validApiKey = getEnvironmentVariable('API_SECRET');

  if (!apiKey || apiKey !== validApiKey) {
    res.status(401).json({
      success: false,
      error: 'Invalid API key'
    });
    return;
  }

  next();
}