import { Router } from 'express';
import { categorySchema, courseSchema } from '@udvexa/shared';
import { adminCrud, listResource, type Resource } from '../../utils/crud';
import { AppError, notFound, ok } from '../../utils/http';
import { queryString } from '../../utils/text';
import { adminBrochureRoutes, Brochure, brochureRoutes } from './brochure';
import { Course, CourseCategory } from './catalogue.models';

const categories: Resource = {
  name: 'Category', model: CourseCategory, schema: categorySchema, search: ['name', 'tagline'], filters: ['isPublished'], slugFrom: 'name',
  beforeDelete: async (doc) => {
    if (await Course.exists({ category: doc._id })) {
      throw new AppError(409, 'CATEGORY_IN_USE', 'Move or delete the courses in this category first.');
    }
  },
};
const courses: Resource = {
  name: 'Course', model: Course, schema: courseSchema, search: ['title', 'summary', 'classLevel'],
  filters: ['category', 'isPublished', 'isPopular'], slugFrom: 'title',
  populate: { path: 'category', select: 'name slug' },
  omitFromLists: ['syllabus', 'classes', 'practice', 'support', 'schedule', 'batches', 'faqs'],
  beforeDelete: async (doc) => { await Brochure.deleteOne({ course: doc._id }); },
  beforeSave: async (data) => {
    if (!(await CourseCategory.exists({ _id: data.category }))) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Choose a category.', [{ field: 'category', message: 'Choose a category' }]);
    }
  },
};

export const categoryRoutes = Router();
categoryRoutes.get('/', async (_req, res) => ok(res, await CourseCategory.find({ isPublished: true }).sort({ order: 1 })));
categoryRoutes.get('/:slug', async (req, res) => {
  const doc = await CourseCategory.findOne({ slug: String(req.params.slug), isPublished: true });
  if (!doc) throw notFound('Category');
  ok(res, doc);
});

export const courseRoutes = Router();
courseRoutes.get('/', async (req, res) => {
  const base: Record<string, unknown> = { isPublished: true };
  const slug = queryString(req.query.category);
  if (slug) base.category = (await CourseCategory.findOne({ slug }))?._id ?? null;
  await listResource(courses, req, res, base);
});
courseRoutes.get('/:slug', async (req, res) => {
  const doc = await Course.findOne({ slug: String(req.params.slug), isPublished: true }).populate(courses.populate!);
  if (!doc) throw notFound('Course');
  ok(res, doc);
});

export const adminCategoryRoutes = adminCrud(categories);
export const adminCourseRoutes = adminCrud(courses).use(adminBrochureRoutes);
courseRoutes.use(brochureRoutes);
