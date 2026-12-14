import { Router } from 'express';
import { achievementSchema, blogSchema, facultySchema, faqSchema, testimonialSchema } from '@udvexa/shared';
import { adminCrud, listResource, type Resource } from '../../utils/crud';
import { notFound, ok } from '../../utils/http';
import { Achievement, Blog, FAQ, Faculty, Testimonial } from './content.models';

const resources: Record<string, Resource> = {
  faculty: { name: 'Faculty profile', model: Faculty, schema: facultySchema, search: ['name', 'subject'], filters: ['isPublished', 'isDemo'] },
  testimonials: { name: 'Testimonial', model: Testimonial, schema: testimonialSchema, search: ['name', 'detail', 'quote'], filters: ['isPublished', 'isDemo'] },
  achievements: { name: 'Result', model: Achievement, schema: achievementSchema, search: ['studentName', 'exam', 'result'], filters: ['isPublished', 'isDemo'] },
  faqs: { name: 'FAQ', model: FAQ, schema: faqSchema, search: ['question', 'answer'], filters: ['group', 'isPublished'] },
  blogs: {
    name: 'Blog post', model: Blog, schema: blogSchema, search: ['title', 'excerpt'], filters: ['isPublished'], slugFrom: 'title',
    sort: { publishedAt: -1, createdAt: -1 },
    beforeSave: (data, existing) => {
      if (data.isPublished && !existing?.publishedAt) data.publishedAt = new Date();
    },
  },
};

/** Public: published items only. */
export const contentRoutes = Router();
for (const [path, resource] of Object.entries(resources)) {
  contentRoutes.get(`/${path}`, (req, res) => listResource(resource, req, res, { isPublished: true }));
}
contentRoutes.get('/blogs/:slug', async (req, res) => {
  const post = await Blog.findOne({ slug: String(req.params.slug), isPublished: true });
  if (!post) throw notFound('Article');
  ok(res, post);
});

export const adminContent: Record<string, Router> = Object.fromEntries(
  Object.entries(resources).map(([path, resource]) => [path, adminCrud(resource)]),
);
