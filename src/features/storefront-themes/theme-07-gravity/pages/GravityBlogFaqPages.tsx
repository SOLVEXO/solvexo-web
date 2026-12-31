/* eslint-disable @typescript-eslint/no-explicit-any -- article block settings are seller-authored JSON */
import { VideoBody, resolveVideo } from '../../VideoSection';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { useMemo } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { handleOf } from '@/utils/activeStoreText';
import { ts } from '@/utils/tStatic';
import { renderRichText } from '@/utils/richText';
import { localizeFields } from '@/utils/storeText';
import { useStoreTextIndex } from '@/features/storefront/storeTextContext';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicBlogPost, apiListPublicBlogPosts, type BlogPostSummary } from '@/api/services/storeBlog';
import { apiListPublicStoreFaqs } from '@/api/services/storeFaq';
import { apiGetPublicStorePage, apiPublicPageMayExist } from '@/api/services/storePages';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { articleJsonLd, blogJsonLd, breadcrumbJsonLd, pageUrlBuilder } from '../../core/seo/jsonLd';
import { useBlogFeed } from '../../core/content/useBlogFeed';
import { baseTheme } from '../theme.base';
import { blogIndexPath, blogPostPath, formatPostDate } from '../../core/content/blogUtils';
import { safeUrl } from '../../core/community/communityFormat';
import { useLoad } from '../../core/pageHooks';
import { GravityBox, GravityError, GravitySkeleton } from '../ui/gravityUi';
import { BlogComments } from './BlogComments';
import { GravityCustomPage, GravityNotFoundPage } from './GravityContentPages';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import '../gravity-content.css';

function PostCard({ post, blogSlug }: { post: BlogPostSummary; blogSlug?: string }) {
  const href = blogPostPath(blogSlug, handleOf(post));
  const date = formatPostDate(post.publishedAt);
  return (
    <article className="gxl-post">
      {post.coverImage && (
        <Link to={href} tabIndex={-1} aria-hidden className="gxl-post-img">
          <img src={post.coverImage} alt="" loading="lazy" decoding="async" />
        </Link>
      )}
      <div className="gxl-meta">
        <span>{date && <>{ts('pg.date_label', 'Date:')} <time dateTime={post.publishedAt ?? undefined}>{date}</time></>}</span>
        {post.authorName && <span>{ts('pg.by_label', 'By:')} {post.authorName}</span>}
      </div>
      <h2><Link to={href}>{post.title}</Link></h2>
      {post.excerpt && <p>{post.excerpt}</p>}
      {!!post.commentCount && <p className="gxl-comments">{post.commentCount === 1 ? ts('gv.oneComment', '1 comment') : ts('gv.nComments', '{{count}} comments', { count: post.commentCount })}</p>}
      <Link to={href} className="gxl-btn">{ts('pg.view_full_story', 'View full story')}</Link>
    </article>
  );
}

/** `/blog` and `/blogs/:blogSlug`: the posts of the store's blogs (all blogs together, or the chosen one). */
export function GravityBlogIndexPage() {
  const { blogSlug } = useParams<{ blogSlug?: string }>();
  const { store } = useStorefront();
  const tag = useSearchParams()[0].get('tag') ?? undefined;
  const feed = useBlogFeed(store.storeId, blogSlug, baseTheme.pagination.postsPerPage, tag);
  const title = feed.title ?? ts('blog.label', 'Blog');
  const desc = ts('pg.stories_guides_and_news_from_store', 'Stories, guides and news from {{store}}.', { store: store.name });
  useStorefrontSeo({ title, description: desc });
  const origin = siteOrigin(); const pathname = sitePathname();
  const urlFor = pageUrlBuilder(origin, pathname);
  useJsonLd('blog', !feed.loading && !feed.error && feed.posts.length ? blogJsonLd({ name: title, description: desc, url: `${origin}${pathname}`, origin, posts: feed.posts, postUrl: slug => urlFor(blogPostPath(blogSlug, slug)) }) : null);

  useGravityPageTitle(title);

  return (
    <div className="gxl-wrap">
      <GravityBox>
        {feed.blogs.length > 1 && (
          <nav aria-label={ts('blog.label', 'Blog')} className="gxl-chips">
            {[{ title: ts('pg.word_all', 'All'), slug: undefined as string | undefined }, ...feed.blogs].map(b => {
              const on = b.slug === blogSlug;
              return <Link key={b.slug ?? 'all'} to={b.slug ? `/blogs/${b.slug}` : '/blog'} aria-current={on ? 'page' : undefined} className={`gxl-chip ${on ? 'is-on' : ''}`}>{b.title}</Link>;
            })}
          </nav>
        )}
        {feed.tags.length > 0 && (
          <nav aria-label={ts('gv.tags', 'Tags')} className="gxl-chips">
            {[undefined, ...feed.tags].map(x => (
              <Link key={x ?? ''} to={x ? `?tag=${encodeURIComponent(x)}` : '?'} aria-current={x === tag ? 'page' : undefined} className={`gxl-chip ${x === tag ? 'is-on' : ''}`}>{x ?? ts('pg.word_all', 'All')}</Link>
            ))}
          </nav>
        )}
        {!feed.loading && !feed.error && feed.posts.length > 0 && <p className="gxl-found">{feed.posts.length === 1 ? ts('pg.one_article_found', '1 article found') : ts('pg.n_articles_found', '{{count}} articles found', { count: feed.posts.length })}</p>}
        {feed.loading ? (
          <div role="status" className="gxl-posts">{[0, 1, 2].map(i => <GravitySkeleton key={i} h={320} />)}</div>
        ) : feed.error ? (
          <GravityError message={ts('pg.we_couldn_t_load_the_posts', "We couldn't load the posts.")} onRetry={feed.retry} />
        ) : feed.posts.length === 0 ? (
          <div className="gxl-empty">{ts('pg.no_posts_yet', 'No posts yet')}</div>
        ) : (
          <>
            <div className="gxl-posts">{feed.posts.map(p => <PostCard key={p.slug} post={p} blogSlug={blogSlug} />)}</div>
            {feed.hasMore && (
              <div className="gxl-more">
                {feed.loadMoreFailed && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#E10600' }}>{ts('pg.we_couldn_t_load_more_posts', "We couldn't load more posts.")}</p>}
                <button type="button" disabled={feed.loadingMore} onClick={() => void feed.loadMore()} className="gxl-btn">
                  {feed.loadMoreFailed ? ts('checkout.tryAgain', 'Try again') : ts('pg.load_more_posts', 'Load more posts')}
                </button>
              </div>
            )}
          </>
        )}
      </GravityBox>
    </div>
  );
}

function ArticleBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        const s = (block.settings ?? {}) as Record<string, any>;
        const key = String((block as { id?: string }).id ?? block._id ?? i);
        switch (block.type) {
          case 'heading': {
            const Tag = s.level === 'h2' ? 'h2' : s.level === 'h4' ? 'h4' : 'h3';
            return <Tag key={key}>{String(s.text ?? '')}</Tag>;
          }
          case 'paragraph':
            return <p key={key}>{renderRichText(String(s.text ?? ''))}</p>;
          case 'image': {
            const src = safeUrl(s.imageUrl);
            if (!src) return null;
            return (
              <figure key={key}>
                <img src={src} alt={s.alt ?? ''} loading="lazy" decoding="async" />
                {s.caption && <figcaption>{s.caption}</figcaption>}
              </figure>
            );
          }
          case 'video': {
            const v = resolveVideo(s);
            if (!v.embed && !v.file) return null;
            return <div key={key} style={{ margin: '18px 0' }}><VideoBody settings={{ width: 'full', ...s, corners: s.corners || 'none' }} radius={0} background="#000" captionColor="#6b6b6b" /></div>;
          }
          case 'quote':
            return <blockquote key={key}><p style={{ margin: 0 }}>“{s.text}”</p>{s.author && <footer style={{ marginTop: 8, fontSize: 13 }}>{s.author}</footer>}</blockquote>;
          case 'list': {
            const items = (Array.isArray(s.items) ? s.items : []) as string[];
            const List = s.style === 'numbered' ? 'ol' : 'ul';
            return <List key={key}>{items.map((it, j) => <li key={j}>{renderRichText(it)}</li>)}</List>;
          }
          case 'divider':
            return <hr key={key} style={{ border: 0, borderTop: '1px solid #e6e6e6', margin: '18px 0' }} />;
          default:
            return null;
        }
      })}
    </>
  );
}

/** `/blog/:postSlug` and `/blogs/:blogSlug/:postSlug`. */
export function GravityBlogPostPage() {
  const { postSlug = '', blogSlug } = useParams<{ postSlug: string; blogSlug?: string }>();
  const { store } = useStorefront();
  const { pathname } = useLocation();
  const { data: post, loading, error, retry } = useLoad(
    () => apiGetPublicBlogPost(store.storeId, postSlug).then(r => r.data).catch((e: { status?: number }) => { if (e?.status === 404) return null; throw e; }),
    [store.storeId, postSlug], `post:${store.storeId}:${postSlug}`,
  );
  const more = useLoad(() => apiListPublicBlogPosts(store.storeId, blogSlug, 1, 12).then(r => r.data?.posts ?? []).catch(() => []), [store.storeId, blogSlug], `posts:${store.storeId}:${blogSlug ?? ''}:related`);

  useStorefrontSeo({ exact: !!post?.seoTitle, title: post ? (post.seoTitle || post.title) : ts('blog.label', 'Blog'), description: post ? (post.seoDescription || post.excerpt || undefined) : undefined, image: post?.coverImage ?? undefined });
  const origin = siteOrigin();
  const urlFor = pageUrlBuilder(origin, pathname);
  const url = `${origin}${pathname}`;
  useJsonLd('article', post ? articleJsonLd({ headline: post.title, description: post.seoDescription || post.excerpt, image: post.coverImage, datePublished: post.publishedAt, dateModified: post.updatedAt, author: post.authorName, storeName: store.name, logo: store.logo, url, origin }) : null);
  useJsonLd('breadcrumb', post ? breadcrumbJsonLd([{ name: store.name, url: urlFor('/') }, { name: ts('blog.label', 'Blog'), url: urlFor(blogIndexPath(blogSlug)) }, { name: post.title, url }]) : null);

  if (loading) return <GravityBox narrow><GravitySkeleton h={320} rows={2} /></GravityBox>;
  if (error) return <GravityBox><GravityError message={ts('pg.we_couldn_t_load_this_article', "We couldn't load this article.")} onRetry={retry} /></GravityBox>;
  if (!post) return <GravityNotFoundPage />;

  const date = formatPostDate(post.publishedAt);
  const cover = safeUrl(post.coverImage);
  const list = more.data ?? [];
  const idx = list.findIndex(p => p.slug === post.slug);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  const shareUrl = encodeURIComponent(url);
  const shareTitle = encodeURIComponent(post.title);

  return (
    <article className="gxl-wrap gxl-art">
      <GravityBox>
        {cover && <img src={cover} alt="" decoding="async" className="gxl-art-cover" />}
        <div className="gxl-meta" style={{ margin: '10px 0 0' }}>
          <span>{date && <>{ts('pg.date_label', 'Date:')} <time dateTime={post.publishedAt ?? undefined}>{date}</time></>}</span>
          {post.authorName && <span>{ts('pg.by_label', 'By:')} {post.authorName}</span>}
        </div>
        <h1>{post.title}</h1>
        {(post.tags ?? []).length > 0 && <div className="gxl-tags">{post.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
        <div className="gxl-body"><ArticleBlocks blocks={post.content ?? []} /></div>
        <div className="gxl-share">
          <span>{ts('pg.share_label', 'Share:')}</span>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook">f</a>
          <a href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareTitle}`} target="_blank" rel="noopener noreferrer" aria-label="X">X</a>
          <a href={`https://pinterest.com/pin/create/button/?url=${shareUrl}&description=${shareTitle}`} target="_blank" rel="noopener noreferrer" aria-label="Pinterest">P</a>
        </div>
        <div className="gxl-nav">
          {prev ? <Link to={blogPostPath(blogSlug, handleOf(prev))}>{ts('pg.previous_article', 'Previous Article')}</Link> : <span className="is-off">{ts('pg.previous_article', 'Previous Article')}</span>}
          {next ? <Link to={blogPostPath(blogSlug, handleOf(next))}>{ts('pg.next_article', 'Next Article')}</Link> : <span className="is-off">{ts('pg.next_article', 'Next Article')}</span>}
        </div>
        {post.commentsEnabled && <BlogComments storeId={store.storeId} postId={post._id} />}
      </GravityBox>
    </article>
  );
}

/** `/faqs` - a seller-built page with slug `faqs` wins (only the seller's sections, no automatic title); otherwise the built-in list of questions. */
export function GravityFaqsPage() {
  const { store } = useStorefront();
  const { data: sellerPage, loading } = useLoad(
    async () => {
      if (!(await apiPublicPageMayExist(store.storeId, 'faqs'))) return null;
      return apiGetPublicStorePage(store.storeId, 'faqs').then(r => r.data ?? null).catch(() => null);
    },
    [store.storeId], `faqpage:${store.storeId}`,
  );
  if (loading) return <GravityBox><GravitySkeleton h={240} rows={2} /></GravityBox>;
  if (sellerPage) return <GravityCustomPage slug="faqs" />;
  return <GravityBuiltInFaqs />;
}

/** The questions the seller manages under Online Store > FAQs, as an accordion. */
function GravityBuiltInFaqs() {
  const { store } = useStorefront();
  const { store: faqStore } = useStorefront();
  useStorefrontSeo({ title: ts('faq.title', 'Frequently asked questions'), description: ts('pg.answers_to_common_questions_about', 'Answers to common questions about shopping at {{store}}.', { store: faqStore.name }) });
  const { data: source, loading, error, retry } = useLoad(() => apiListPublicStoreFaqs(store.storeId).then(r => r.data ?? []), [store.storeId], `faqs:${store.storeId}`);
  const textIndex = useStoreTextIndex();
  const data = useMemo(() => (source ? source.map(f => localizeFields(f, `faq:${f._id}`, textIndex)) : source), [source, textIndex]);
  const jsonLd = data && data.length > 0 ? JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: data.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  }).replace(/</g, '\\u003c') : null;

  useGravityPageTitle(ts('faq.title', 'Frequently asked questions'));
  return (
    <div className="gxl-wrap">
      <GravityBox>
        <div className="gxl-faq">
          {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
          {loading ? <GravitySkeleton h={68} rows={4} />
            : error ? <GravityError message={ts('pg.we_couldn_t_load_the_questions_right_now', "We couldn't load the questions right now.")} onRetry={retry} />
            : !data || data.length === 0 ? <div className="gxl-empty">{ts('pg.no_questions_yet', 'No questions yet')}</div>
            : data.map(f => (
              <details key={f._id}>
                <summary>{f.question}<i aria-hidden>+</i></summary>
                <p>{f.answer}</p>
              </details>
            ))}
        </div>
      </GravityBox>
    </div>
  );
}
