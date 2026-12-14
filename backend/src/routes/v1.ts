import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth, requireRole } from '../middleware/auth';
import { adminCategoryRoutes, adminCourseRoutes, categoryRoutes, courseRoutes } from '../modules/catalogue/catalogue.routes';
import { adminContent, contentRoutes } from '../modules/content/content.routes';
import { adminEnquiryRoutes, enquiryRoutes } from '../modules/enquiries/enquiry.routes';
import { adminSiteRoutes, adminStatsRoutes, adminUploadRoutes, siteRoutes } from '../modules/site/site.routes';
import { adminUserRoutes } from '../modules/users/user.routes';
import { adminStudyRoutes, studyRoutes } from '../modules/study/study.routes';
import { adminLessonRoutes, courseLessonRoutes, myRoutes } from '../modules/lessons/lesson.routes';
import { authRoutes } from '../modules/auth/auth.routes';
import { dashboardRoutes } from '../modules/dashboard/dashboard.routes';
import { adminOverviewRoutes } from '../modules/dashboard/admin-overview.routes';
import { adminFormRoutes, formRoutes } from '../modules/forms/form.routes';
import { ok } from '../utils/http';

export const v1 = Router();

v1.get('/health', (_req, res) => {
  const database = mongoose.connection.readyState === 1;
  ok(res, { database }, database ? 'Healthy' : 'Database unavailable', undefined, database ? 200 : 503);
});

// Public
v1.use('/auth', authRoutes);
v1.use('/categories', categoryRoutes);
v1.use('/courses', courseLessonRoutes, courseRoutes);
v1.use('/my', myRoutes, dashboardRoutes);
v1.use('/enquiries', enquiryRoutes);
// Any website form can post here; see modules/forms/form.service.ts.
v1.use('/forms', formRoutes);
v1.use('/site', siteRoutes);
v1.use('/study-materials', studyRoutes);

// Staff. Faculty accounts can write blog posts and upload images for them; everything else is admin only.
const admin = Router();
admin.use(requireAuth, requireRole('admin', 'faculty'));
admin.use('/blogs', adminContent.blogs);
admin.use('/uploads', adminUploadRoutes);
admin.use(requireRole('admin'));
admin.use('/stats', adminStatsRoutes);
admin.use('/overview', adminOverviewRoutes);
admin.use('/categories', adminCategoryRoutes);
admin.use('/courses', adminCourseRoutes);
admin.use('/lessons', adminLessonRoutes);
admin.use('/enquiries', adminEnquiryRoutes);
admin.use('/forms', adminFormRoutes);
admin.use('/users', adminUserRoutes);
admin.use('/faculty', adminContent.faculty);
admin.use('/testimonials', adminContent.testimonials);
admin.use('/achievements', adminContent.achievements);
admin.use('/faqs', adminContent.faqs);
admin.use('/site', adminSiteRoutes);
admin.use('/study-materials', adminStudyRoutes);
v1.use('/admin', admin);

v1.use(contentRoutes);
