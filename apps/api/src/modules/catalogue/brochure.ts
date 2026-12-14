import { Router } from 'express';
import { isValidObjectId, Schema, model, type Model } from 'mongoose';
import multer from 'multer';
import { AppError, created, notFound, ok } from '../../utils/http';
import { Course } from './catalogue.models';

/** Brochure PDFs are kept in MongoDB, so they work without a file storage account and survive a redeploy. */
export const Brochure = model('Brochure', new Schema({
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, unique: true },
  data: { type: Buffer, required: true },
}, { timestamps: true })) as unknown as Model<any>;

const MAX_MB = 10;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 } }).single('brochure');

const load = async (id: string) => {
  const course = isValidObjectId(id) ? await Course.findById(id) : null;
  if (!course) throw notFound('Course');
  return course;
};

export const adminBrochureRoutes = Router();
adminBrochureRoutes.post('/:id/brochure', (req, res, next) => {
  upload(req, res, (error: any) => next(error?.code === 'LIMIT_FILE_SIZE' ? new AppError(400, 'UPLOAD_ERROR', `Choose a PDF smaller than ${MAX_MB} MB.`) : error));
}, async (req, res) => {
  const course = await load(String(req.params.id));
  // The file's own first bytes are checked, because the name and type sent by a browser can be wrong.
  if (!req.file || req.file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw new AppError(400, 'UPLOAD_ERROR', 'Choose a PDF file.');
  await Brochure.updateOne({ course: course._id }, { data: req.file.buffer }, { upsert: true });
  course.brochure = { name: req.file.originalname.slice(0, 160), size: req.file.size, updatedAt: new Date() };
  await course.save();
  created(res, course.brochure, 'Brochure uploaded.');
});
adminBrochureRoutes.delete('/:id/brochure', async (req, res) => {
  const course = await load(String(req.params.id));
  await Brochure.deleteOne({ course: course._id });
  course.brochure = null;
  await course.save();
  ok(res, null, 'Brochure removed.');
});

export const brochureRoutes = Router();
brochureRoutes.get('/:slug/brochure', async (req, res) => {
  const course = await Course.findOne({ slug: String(req.params.slug), isPublished: true }).select('slug');
  const file = course && await Brochure.findOne({ course: course._id });
  if (!file) throw notFound('Brochure');
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="udvexa-${course.slug}-brochure.pdf"`, 'X-Content-Type-Options': 'nosniff' });
  res.send(file.data);
});
