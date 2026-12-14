import type { Response } from 'express';
import type { PageMeta } from '@udvexa/shared';

/** An error that is safe to show to the caller. */
export class AppError extends Error {
  status: number;
  code: string;
  details?: { field: string; message: string }[];
  constructor(status: number, code: string, message: string, details?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
export const notFound = (what: string) => new AppError(404, 'NOT_FOUND', `${what} was not found.`);

export function ok(res: Response, data: unknown, message = 'OK', meta?: PageMeta, status = 200) {
  res.status(status).json({ success: true, message, data, ...(meta && { meta }) });
}
export const created = (res: Response, data: unknown, message: string) => ok(res, data, message, undefined, 201);
