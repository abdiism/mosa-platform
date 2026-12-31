import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ApiFailure, ApiSuccess } from '@mosa/shared';

/**
 * Application error carrying an explicit safe HTTP status and machine code.
 * Never exposed with internal stack traces or database details.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  const payload: ApiSuccess<T> = { ok: true, data };
  res.status(statusCode).json(payload);
}

export function sendFailure(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const payload: ApiFailure = {
    ok: false,
    error: details !== undefined ? { code, message, details } : { code, message },
  };
  res.status(statusCode).json(payload);
}

/**
 * Wraps sync or async Express 4 handlers so rejected promises always forward to error middleware.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => unknown | Promise<unknown>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Safely extracts a single string route parameter under Express 5 param typings.
 */
export function getRouteParam(value: string | string[] | undefined, name = 'parameter'): string {
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return value[0];
  }
  throw new AppError(400, 'INVALID_PARAMETER', `Missing or invalid route ${name}.`);
}
