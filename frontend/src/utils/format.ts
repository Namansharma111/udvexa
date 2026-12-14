export const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const rupees = (amount: number) => inr.format(amount);
/** A file size people can read, such as 820 KB or 2.4 MB. */
export const fileSize = (bytes: number) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);

export const discountOf = (p: { price: number; originalPrice: number }) => (p.price > 0 && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0);
export const courseDates = (c: { startMonth: string; endMonth: string }) => [c.startMonth, c.endMonth].filter(Boolean).join(' – ');
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const coursePath = (c: { slug: string; category: { slug: string } | null }) => `/courses/${c.category?.slug ?? 'all'}/${c.slug}`;
