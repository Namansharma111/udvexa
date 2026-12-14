import { Router, type Request, type Response } from 'express';
import { isValidObjectId, type Model } from 'mongoose';
import type { ZodType } from 'zod';
import { validate } from '../middleware/validate';
import { created, notFound, ok } from './http';
import { escapeRegex, queryString, slugify } from './text';

export interface Resource {
  name: string;
  model: Model<any>;
  schema: ZodType;
  search: string[];
  /** Query parameters that may be used as exact-match filters. */
  filters?: string[];
  sort?: Record<string, 1 | -1>;
  /** Field to derive a slug from when the slug is left blank. */
  slugFrom?: string;
  populate?: { path: string; select: string };
  /** Large fields left out of lists and returned only with a single record. */
  omitFromLists?: string[];
  beforeSave?: (data: Record<string, any>, existing: any | null) => Promise<void> | void;
  beforeDelete?: (doc: any) => Promise<void> | void;
}

export async function listResource(r: Resource, req: Request, res: Response, base: Record<string, unknown> = {}) {
  const page = Math.max(1, Number.parseInt(queryString(req.query.page), 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(queryString(req.query.limit), 10) || 20));
  const where: Record<string, unknown> = { ...base };
  for (const key of r.filters ?? []) {
    const value = queryString(req.query[key]);
    if (!value || key in base) continue;
    const path: any = r.model.schema.path(key);
    if (path?.instance === 'ObjectId' && !isValidObjectId(value)) continue;
    where[key] = value === 'true' ? true : value === 'false' ? false : value;
  }
  const q = queryString(req.query.q);
  if (q) where.$or = r.search.map((field) => ({ [field]: new RegExp(escapeRegex(q), 'i') }));

  let query: any = r.model.find(where).sort(r.sort ?? { order: 1, createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  if (r.omitFromLists) query = query.select(r.omitFromLists.map((f) => `-${f}`).join(' '));
  if (r.populate) query = query.populate(r.populate);
  const [items, total] = await Promise.all([query, r.model.countDocuments(where)]);
  ok(res, items, 'OK', { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

/** Create, read, update and delete routes for the admin area. Access control is applied where the router is mounted. */
export function adminCrud(r: Resource) {
  const router = Router();
  const load = async (req: Request) => {
    const id = String(req.params.id);
    const doc = isValidObjectId(id) ? await r.model.findById(id) : null;
    if (!doc) throw notFound(r.name);
    return doc;
  };
  const prepare = async (data: Record<string, any>, existing: any | null) => {
    if (r.slugFrom && !data.slug) data.slug = existing?.slug ?? slugify(data[r.slugFrom]);
    await r.beforeSave?.(data, existing);
    return data;
  };

  router.get('/', (req, res) => listResource(r, req, res));
  router.get('/:id', async (req, res) => ok(res, await load(req)));
  router.post('/', validate(r.schema), async (req, res) => {
    created(res, await r.model.create(await prepare(req.body, null)), `${r.name} added.`);
  });
  router.put('/:id', validate(r.schema), async (req, res) => {
    const doc = await load(req);
    doc.set(await prepare(req.body, doc));
    await doc.save();
    ok(res, doc, `${r.name} saved.`);
  });
  router.delete('/:id', async (req, res) => {
    const doc = await load(req);
    await r.beforeDelete?.(doc);
    await doc.deleteOne();
    ok(res, null, `${r.name} deleted.`);
  });
  return router;
}
