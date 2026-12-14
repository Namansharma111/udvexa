import { Router } from 'express';
import { isValidObjectId, Schema, model, type Model } from 'mongoose';
import multer from 'multer';
import { STUDY_CATEGORIES, studyMaterialSchema } from '@udvexa/shared';
import { adminCrud, listResource, type Resource } from '../../utils/crud';
import { AppError, created, notFound, ok } from '../../utils/http';
import { baseOptions } from '../../utils/model';
import { slugify } from '../../utils/text';

const slugs = STUDY_CATEGORIES.map((c) => c.slug);

export const StudyMaterial = model('StudyMaterial', new Schema({
  title: { type: String, required: true },
  category: { type: String, enum: slugs, required: true, index: true },
  subject: { type: String, default: '' },
  classLevel: { type: String, default: '' },
  description: { type: String, default: '' },
  order: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: true },
  /** Set by the file routes. The PDF itself is in the StudyFile collection, so lists stay small. */
  file: { type: new Schema({ name: String, size: Number, updatedAt: Date }, { _id: false }), default: null },
}, baseOptions)) as unknown as Model<any>;

/** PDFs are stored in MongoDB and only read when someone opens or downloads one. */
const StudyFile = model('StudyFile', new Schema({
  material: { type: Schema.Types.ObjectId, ref: 'StudyMaterial', required: true, unique: true },
  data: { type: Buffer, required: true },
}, { timestamps: true })) as unknown as Model<any>;

const resource: Resource = {
  name: 'Study material', model: StudyMaterial, schema: studyMaterialSchema, search: ['title', 'subject', 'classLevel'],
  filters: ['category', 'isPublished'], sort: { order: 1, createdAt: -1 },
  beforeDelete: async (doc) => { await StudyFile.deleteOne({ material: doc._id }); },
};

export const studyRoutes = Router();
studyRoutes.get('/', (req, res) => listResource(resource, req, res, { isPublished: true }));
// The PDF opens in the browser by default; ?download=1 saves it instead.
studyRoutes.get('/:id/file', async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await StudyMaterial.findOne({ _id: id, isPublished: true }) : null;
  const file = doc && await StudyFile.findOne({ material: doc._id });
  if (!file) throw notFound('PDF');
  const name = `udvexa-${doc.category}-${slugify(doc.title) || 'material'}.pdf`;
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `${req.query.download ? 'attachment' : 'inline'}; filename="${name}"`,
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(file.data);
});

const MAX_MB = 20;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 } }).single('file');

export const adminStudyRoutes = adminCrud(resource);
adminStudyRoutes.post('/:id/file', (req, res, next) => {
  upload(req, res, (error: any) => next(error?.code === 'LIMIT_FILE_SIZE' ? new AppError(400, 'UPLOAD_ERROR', `Choose a PDF smaller than ${MAX_MB} MB.`) : error));
}, async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await StudyMaterial.findById(id) : null;
  if (!doc) throw notFound('Study material');
  // The file's own first bytes are checked, because the name and type sent by a browser can be wrong.
  if (!req.file || req.file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw new AppError(400, 'UPLOAD_ERROR', 'Choose a PDF file.');
  await StudyFile.updateOne({ material: doc._id }, { data: req.file.buffer }, { upsert: true });
  doc.file = { name: req.file.originalname.slice(0, 160), size: req.file.size, updatedAt: new Date() };
  await doc.save();
  created(res, doc.file, 'PDF uploaded.');
});
adminStudyRoutes.delete('/:id/file', async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await StudyMaterial.findById(id) : null;
  if (!doc) throw notFound('Study material');
  await StudyFile.deleteOne({ material: doc._id });
  doc.file = null;
  await doc.save();
  ok(res, null, 'PDF removed.');
});
