import { useEffect } from 'react';
import routes from './routes.json';

interface Seo { title?: string; description?: string; image?: string; type?: string; noindex?: boolean; jsonLd?: object }

function meta(attr: 'name' | 'property', key: string, value: string | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!value) return void (key === 'robots' && el?.remove());
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  el.content = value;
}

/** Sets the title, description, social tags, canonical link and structured data for the current page. */
export function useSeo(page: keyof typeof routes | Seo) {
  const seo: Seo = typeof page === 'string' ? routes[page] : page;
  const key = JSON.stringify(seo);
  useEffect(() => {
    const s: Seo = JSON.parse(key);
    if (!s.title) return;
    document.title = s.title;
    meta('name', 'description', s.description);
    meta('property', 'og:title', s.title);
    meta('property', 'og:description', s.description);
    meta('property', 'og:type', s.type ?? 'website');
    meta('property', 'og:url', location.origin + location.pathname);
    meta('property', 'og:image', s.image || `${location.origin}/og.png`);
    meta('name', 'robots', s.noindex ? 'noindex' : undefined);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = location.origin + location.pathname;

    if (!s.jsonLd) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', ...s.jsonLd });
    document.head.append(script);
    return () => script.remove();
  }, [key]);
}
