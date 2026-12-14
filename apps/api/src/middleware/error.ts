import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/http';

export const notFoundHandler: RequestHandler = (req) => {
  throw new AppError(404, 'ROUTE_NOT_FOUND', `No API route for ${req.method} ${req.path}.`);
};

function toAppError(error: any): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    const details = error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return new AppError(422, 'VALIDATION_ERROR', 'Some details need correcting.', details);
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError(422, 'VALIDATION_ERROR', 'Some details need correcting.', details);
  }
  if (error instanceof mongoose.Error.CastError) return new AppError(400, 'BAD_REQUEST', 'That request is not valid.');
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
    return new AppError(409, 'ALREADY_EXISTS', `That ${field} is already in use.`, [{ field, message: 'Already in use' }]);
  }
  if (error instanceof multer.MulterError) {
    return new AppError(400, 'UPLOAD_ERROR', error.code === 'LIMIT_FILE_SIZE' ? 'Images must be smaller than 5 MB.' : 'That upload is not valid.');
  }
  if (error?.type === 'entity.parse.failed') return new AppError(400, 'BAD_JSON', 'The request body is not valid JSON.');
  if (error?.type === 'entity.too.large') return new AppError(413, 'TOO_LARGE', 'That request is too large.');
  return new AppError(500, 'SERVER_ERROR', 'Something went wrong on our side. Try again in a moment.');
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const e = toAppError(error);
  if (e.status === 500) console.error(error);
  res.status(e.status).json({ success: false, error: { code: e.code, message: e.message, ...(e.details && { details: e.details }) } });
};
