import Markdown from 'react-markdown';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { statusOf } from '@/api/client';
import { Breadcrumbs, PageHeader } from '@/components/ui/Section';
import { ErrorNotice, Loaded, Notice, PageSpinner } from '@/components/ui/States';
import { useBlog, useBlogs } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import { formatDate } from '@/utils/format';
import { NotFoundPage } from './InfoPages';

export function BlogPage() {
  useSeo('/blog');
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const query = useBlogs(page);
  return (
    <>
      <PageHeader title="Blog" text="Practical advice on studying, revision and exams." crumbs={[{ label: 'Blog' }]} />
      <div className="wrap pb-28">
        <Loaded query={query}>
          {({ items, meta }) => items.length === 0 ? <Notice title="No articles yet">New articles will appear here.</Notice> : (
            <>
              <ul className="border-t border-line">
                {items.map((b) => (
                  <li key={b.id} className="grid gap-x-12 gap-y-3 border-b border-line py-9 md:grid-cols-[11rem_1fr]">
                    <p className="pt-1 text-muted">{formatDate(b.publishedAt)}</p>
                    <div className="flex flex-wrap items-start justify-between gap-8">
                      <div className="max-w-[60ch]">
                        <h2 className="text-[1.75rem]"><Link to={`/blog/${b.slug}`} className="hover:text-royal">{b.title}</Link></h2>
                        <p className="mt-3 text-lg">{b.excerpt}</p>
                        <p className="mt-3 text-muted">{b.tags.join(', ')}</p>
                      </div>
                      {b.image && <img src={b.image} alt="" loading="lazy" className="w-52 rounded-md border border-line object-cover" />}
                    </div>
                  </li>
                ))}
              </ul>
              {meta.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between">
                  <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })}>Newer articles</button>
                  <span className="text-muted">Page {page} of {meta.totalPages}</span>
                  <button type="button" className="btn btn-outline" disabled={page >= meta.totalPages} onClick={() => setParams({ page: String(page + 1) })}>Older articles</button>
                </div>
              )}
            </>
          )}
        </Loaded>
      </div>
    </>
  );
}

export function ArticlePage() {
  const { slug = '' } = useParams();
  const query = useBlog(slug);
  const post = query.data;
  useSeo({
    title: post && `${post.title} | Udvexa`, description: post?.excerpt, image: post?.image, type: 'article',
    jsonLd: post && { '@type': 'Article', headline: post.title, description: post.excerpt, datePublished: post.publishedAt, dateModified: post.updatedAt, author: { '@type': 'Organization', name: post.author } },
  });
  if (query.isPending) return <PageSpinner />;
  if (!post) return statusOf(query.error) === 404 ? <NotFoundPage /> : <div className="wrap section"><ErrorNotice error={query.error} retry={query.refetch} /></div>;
  return (
    <article className="wrap pt-10 pb-28 lg:pt-14">
      <div className="mx-auto max-w-[44rem]">
        <Breadcrumbs items={[{ label: 'Blog', to: '/blog' }, { label: post.title }]} />
        <h1 className="h-page">{post.title}</h1>
        <p className="mt-6 border-b border-line pb-6 text-muted">By {post.author}, {formatDate(post.publishedAt)}</p>
        {post.image && <img src={post.image} alt="" className="mt-8 w-full rounded-lg border border-line" />}
        <div className="prose mt-8 text-lg"><Markdown>{post.body}</Markdown></div>
      </div>
    </article>
  );
}
