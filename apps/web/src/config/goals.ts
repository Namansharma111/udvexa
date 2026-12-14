/** How each course category looks: its colours, its sticker and the line under its goal card. Keyed by web address. */
export interface Goal {
  sticker: string;
  /** "Become a" + "Doctor". The second part is emphasised. */
  line: [string, string];
  /** Card background. */
  colour: string;
  /** Darker shade, readable as text on white and behind white text. */
  accent: string;
}

const goals: Record<string, Goal> = {
  neet: { sticker: 'NEET', line: ['Become a', 'Doctor'], colour: '#3B9BF5', accent: '#1D5FD1' },
  jee: { sticker: 'JEE', line: ['Become an', 'Engineer'], colour: '#FB923C', accent: '#B84A08' },
  foundation: { sticker: 'Class 6 to 10', line: ['Build Your', 'Foundation'], colour: '#4ABF6A', accent: '#157A3A' },
};
const order = ['neet', 'jee', 'foundation'];

export const goalFor = (c?: { slug: string; name?: string } | null): Goal =>
  (c && goals[c.slug]) || { sticker: c?.name ?? 'Course', line: ['Explore', c?.name ?? 'courses'], colour: '#5B7FE0', accent: '#244FC5' };
export const byGoal = <T extends { slug: string }>(list: T[]) => {
  const rank = (c: T) => (order.includes(c.slug) ? order.indexOf(c.slug) : order.length);
  return [...list].sort((a, b) => rank(a) - rank(b));
};
