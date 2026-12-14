import { useQuery } from '@tanstack/react-query';
import { contentService as c } from '@/services/content';

export const useSite = () => useQuery({ queryKey: ['site'], queryFn: c.site });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: c.categories });
export const useCourses = () => useQuery({ queryKey: ['courses'], queryFn: c.courses });
export const useCourse = (slug: string) => useQuery({ queryKey: ['courses', slug], queryFn: () => c.course(slug) });
export const useFaculty = () => useQuery({ queryKey: ['faculty'], queryFn: c.faculty });
export const useTestimonials = () => useQuery({ queryKey: ['testimonials'], queryFn: c.testimonials });
export const useAchievements = () => useQuery({ queryKey: ['achievements'], queryFn: c.achievements });
export const useFaqs = () => useQuery({ queryKey: ['faqs'], queryFn: c.faqs });
export const useBlogs = (page: number) => useQuery({ queryKey: ['blogs', page], queryFn: () => c.blogs(page) });
export const useBlog = (slug: string) => useQuery({ queryKey: ['blogs', 'post', slug], queryFn: () => c.blog(slug) });
