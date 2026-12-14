import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/** Replaces req.body with the parsed value, so unknown fields never reach a controller. */
export const validate = (schema: ZodType): RequestHandler => (req, _res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};
