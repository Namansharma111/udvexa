import { Schema, model, type Model } from 'mongoose';
import { baseOptions } from '../../utils/model';

const text = { type: String, default: '' };
const required = { type: String, required: true };
const flag = (value: boolean) => ({ type: Boolean, default: value });
const order = { type: Number, default: 0 };

const facultySchema = new Schema({ name: required, subject: required, qualification: text, experience: text, bio: text, image: text, isDemo: flag(false), order, isPublished: flag(true) }, baseOptions);
const testimonialSchema = new Schema({ name: required, detail: required, quote: required, image: text, isDemo: flag(false), order, isPublished: flag(true) }, baseOptions);
const achievementSchema = new Schema({ studentName: required, exam: required, result: required, year: text, note: text, image: text, isDemo: flag(false), order, isPublished: flag(true) }, baseOptions);
const faqSchema = new Schema({ question: required, answer: required, group: text, order, isPublished: flag(true) }, baseOptions);
for (const s of [facultySchema, testimonialSchema, achievementSchema, faqSchema]) (s as Schema).index({ isPublished: 1, order: 1 });

const blogSchema = new Schema({
  title: required,
  slug: { type: String, required: true, unique: true },
  excerpt: required, body: required, author: required,
  tags: [String],
  image: text,
  isPublished: flag(false),
  publishedAt: { type: Date, default: null },
}, baseOptions);
blogSchema.index({ isPublished: 1, publishedAt: -1 });

export const Faculty = model('Faculty', facultySchema) as unknown as Model<any>;
export const Testimonial = model('Testimonial', testimonialSchema) as unknown as Model<any>;
export const Achievement = model('Achievement', achievementSchema) as unknown as Model<any>;
export const FAQ = model('FAQ', faqSchema) as unknown as Model<any>;
export const Blog = model('Blog', blogSchema) as unknown as Model<any>;
