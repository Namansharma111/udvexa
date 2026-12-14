export const slugify = (value: string) =>
  value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Query parameters are only ever used as plain strings, which rules out operator injection. */
export const queryString = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 200) : '');
