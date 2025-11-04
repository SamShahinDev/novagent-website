import { Request, Response, NextFunction } from 'express';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { ZodError } from 'zod';
import { ApiResponse } from '../types/index.js';
import { isDevelopment } from '../utils/helpers.js';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  isOperational?: boolean;
}

export class CustomError extends Error implements AppError {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends CustomError {
  constructor(message: string, field?: string) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends CustomError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends CustomError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class UnauthorizedError extends CustomError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends CustomError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

export class RateLimitError extends CustomError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
    this.name = 'RateLimitError';
  }
}

export class ServiceUnavailableError extends CustomError {
  constructor(message: string = 'Service temporarily unavailable') {
    super(message, 503, 'SERVICE_UNAVAILABLE');
    this.name = 'ServiceUnavailableError';
  }
}

function handlePrismaError(error: PrismaClientKnownRequestError): CustomError {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      const field = error.meta?.target as string[] | string;
      const fieldName = Array.isArray(field) ? field[0] : field;
      return new ConflictError(`${fieldName} already exists`);
    
    case 'P2025':
      // Record not found
      return new NotFoundError('Record');
    
    case 'P2003':
      // Foreign key constraint violation
      return new ValidationError('Invalid reference to related record');
    
    case 'P2014':
      // Required relation violation
      return new ValidationError('Required relation is missing');
    
    case 'P2016':
      // Query interpretation error
      return new ValidationError('Invalid query parameters');
    
    case 'P2021':
      // Table does not exist
      return new CustomError('Database table not found', 500, 'DATABASE_ERROR');
    
    case 'P1001':
      // Database connection error
      return new ServiceUnavailableError('Database connection failed');
    
    default:
      console.error('Unhandled Prisma error:', error);
      return new CustomError('Database operation failed', 500, 'DATABASE_ERROR');
  }
}

function handleZodError(error: ZodError): CustomError {
  const errors = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message
  }));
  
  return new CustomError('Validation failed', 400, 'VALIDATION_ERROR') as any;
}

export function errorHandler(
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let customError: CustomError;

  // Handle known error types
  if (error instanceof CustomError) {
    customError = error;
  } else if (error instanceof PrismaClientKnownRequestError) {
    customError = handlePrismaError(error);
  } else if (error instanceof ZodError) {
    customError = handleZodError(error);
  } else if (error.name === 'JsonWebTokenError') {
    customError = new UnauthorizedError('Invalid token');
  } else if (error.name === 'TokenExpiredError') {
    customError = new UnauthorizedError('Token expired');
  } else if (error.name === 'ValidationError') {
    customError = new ValidationError(error.message);
  } else {
    // Unknown error
    console.error('Unhandled error:', error);
    customError = new CustomError(
      isDevelopment() ? error.message : 'Internal server error',
      500,
      'INTERNAL_ERROR'
    );
  }

  // Log error for monitoring
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    error: {
      name: customError.name,
      message: customError.message,
      code: customError.code,
      statusCode: customError.statusCode,
      stack: isDevelopment() ? customError.stack : undefined
    }
  };

  if (customError.statusCode >= 500) {
    console.error('Server Error:', logData);
  } else if (customError.statusCode >= 400) {
    console.warn('Client Error:', logData);
  }

  // Build error response
  const response: ApiResponse = {
    success: false,
    error: customError.message,
    message: customError.message
  };

  // Add additional details in development
  if (isDevelopment()) {
    (response as any).details = {
      code: customError.code,
      stack: customError.stack
    };
  }

  // Handle Zod validation errors specially
  if (error instanceof ZodError) {
    response.errors = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message
    }));
  }

  res.status(customError.statusCode).json(response);
}

// 404 handler for unmatched routes
export function notFoundHandler(req: Request, res: Response): void {
  const response: ApiResponse = {
    success: false,
    error: 'Endpoint not found',
    message: `Cannot ${req.method} ${req.path}`
  };

  res.status(404).json(response);
}

// Async error wrapper
export function asyncHandler<T extends Request = Request>(
  fn: (req: T, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: T, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Request timeout handler
export function timeoutHandler(timeoutMs: number = 30000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          error: 'Request timeout',
          message: 'Request took too long to process'
        });
      }
    }, timeoutMs);

    // Clear timeout when response is finished
    res.on('finish', () => clearTimeout(timeout));
    res.on('close', () => clearTimeout(timeout));

    next();
  };
}

export default {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  timeoutHandler,
  CustomError,
  ValidationError,
  NotFoundError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  RateLimitError,
  ServiceUnavailableError
};