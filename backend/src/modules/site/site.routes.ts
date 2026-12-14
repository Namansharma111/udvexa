import { Router } from 'express';
import multer from 'multer';
import { siteContentSchema, usatSchema } from '@udvexa/shared';
import { validate } from '../../middleware/validate';
import { uploadImage } from '../../services/images';
import { AppError, created, notFound, ok } from '../../utils/http';
import { Course } from '../catalogue/catalogue.models';
import { Blog, Faculty } from '../content/content.models';
import { Enquiry } from '../enquiries/enquiry.model';
import { User } from '../users/user.model';
import { SiteContent } from './site.model';

export const siteRoutes = Router();
siteRoutes.get('/', async (_req, res) => {
  const doc = await SiteContent.findOne({ key: 'site' });
  if (!doc) throw notFound('Site content');
  ok(res, doc.content);
});

siteRoutes.get('/usat', async (_req, res) => {
  const doc = await SiteContent.findOne({ key: 'usat' });
  if (!doc) throw notFound('Scholarship test');
  ok(res, doc.content);
});

export const adminSiteRoutes = Router();
adminSiteRoutes.put('/usat', validate(usatSchema), async (req, res) => {
  await SiteContent.updateOne({ key: 'usat' }, { content: req.body }, { upsert: true });
  ok(res, req.body, 'Scholarship test saved.');
});
adminSiteRoutes.put('/', validate(siteContentSchema), async (req, res) => {
  await SiteContent.updateOne({ key: 'site' }, { content: req.body }, { upsert: true });
  ok(res, req.body, 'Website content saved.');
});

export const adminStatsRoutes = Router();
adminStatsRoutes.get('/', async (_req, res) => {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [newEnquiries, enquiries30d, students, courses, faculty, posts, byStatus, byCourse, recent] = await Promise.all([
    Enquiry.countDocuments({ status: 'new' }),
    Enquiry.countDocuments({ createdAt: { $gte: since } }),
    User.countDocuments({ role: 'student' }),
    Course.countDocuments({ isPublished: true }),
    Faculty.countDocuments({ isPublished: true }),
    Blog.countDocuments({ isPublished: true }),
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Enquiry.aggregate([{ $group: { _id: '$interestedCourse', count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }, { $limit: 6 }]),
    Enquiry.find().sort({ createdAt: -1 }).limit(6),
  ]);
  const rows = (items: any[]) => items.map((i) => ({ label: i._id, count: i.count }));
  ok(res, { newEnquiries, enquiries30d, students, courses, faculty, posts, byStatus: rows(byStatus), byCourse: rows(byCourse), recent });
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
    else cb(new AppError(400, 'UPLOAD_ERROR', 'Choose a JPG, PNG or WebP image.'));
  },
});
export const adminUploadRoutes = Router();
adminUploadRoutes.post('/', upload.single('image'), async (req, res) => {
  if (!req.file) throw new AppError(400, 'UPLOAD_ERROR', 'Choose an image to upload.');
  created(res, { url: await uploadImage(req.file.buffer) }, 'Image uploaded.');
});
