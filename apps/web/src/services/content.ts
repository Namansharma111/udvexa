import type { ApiSuccess, TestSession, Achievement, Blog, Category, CourseLessons, CourseWithCategory, Faculty, Faq, Lesson, LessonPlayback, SiteContent, Testimonial, Usat } from '@udvexa/shared';
import { get, getPage, http } from '@/api/client';

const all = async <T>(url: string, params?: Record<string, unknown>) => (await getPage<T>(url, { limit: 100, ...params })).items;

export const contentService = {
  site: () => get<SiteContent>('/site'),
  usat: () => get<Usat>('/site/usat'),
  categories: () => get<Category[]>('/categories'),
  courses: () => all<CourseWithCategory>('/courses'),
  course: (slug: string) => get<CourseWithCategory>(`/courses/${slug}`),
  lessons: (slug: string) => get<CourseLessons>(`/courses/${slug}/lessons`),
  play: (slug: string, id: string) => get<LessonPlayback>(`/courses/${slug}/lessons/${id}/play`),
  startTest: async (slug: string, id: string) => (await http.post<ApiSuccess<TestSession>>(`/courses/${slug}/lessons/${id}/test/start`)).data.data,
  complete: async (slug: string, id: string) => { await http.post(`/courses/${slug}/lessons/${id}/complete`); },
  saveAnswers: async (slug: string, id: string, answers: (number | null)[]) => { await http.put(`/courses/${slug}/lessons/${id}/test/answers`, { answers }); },
  submitTest: async (slug: string, id: string, answers: (number | null)[]) => (await http.post<ApiSuccess<TestSession>>(`/courses/${slug}/lessons/${id}/test/submit`, { answers })).data.data,
  myCourses: () => get<{ course: CourseWithCategory; nextLive: Lesson | null; recorded: number }[]>('/my/courses'),
  faculty: () => all<Faculty>('/faculty'),
  testimonials: () => all<Testimonial>('/testimonials'),
  achievements: () => all<Achievement>('/achievements'),
  faqs: () => all<Faq>('/faqs'),
  blogs: (page: number) => getPage<Blog>('/blogs', { page, limit: 9 }),
  blog: (slug: string) => get<Blog>(`/blogs/${slug}`),
};
