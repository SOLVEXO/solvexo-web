import client from '../client';
import { ENDPOINTS } from '../endpoints';
import type { Block } from './storefrontTypes';
import { localizeBlogPost } from '../../utils/activeStoreText';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export type BlogPostStatus = 'draft' | 'scheduled' | 'published';

export interface BlogPostData {
  _id:         string;
  storeId:     string;
  blogId:      string | null;
  title:       string;
  slug:        string;
  coverImage:  string | null;
  excerpt:     string;
  /** Per-language title / excerpt / SEO (locale -> values), as saved in Translate & adapt. */
  translations?: Record<string, { title?: string; description?: string | null; handle?: string | null; metaTitle?: string | null; metaDescription?: string | null }> | null;
  /** Shown as the article's byline. Empty string = not set. */
  authorName:  string;
  /** Search-engine listing overrides — null falls back to `title`/`excerpt` on render, same convention as StorePage's `seo` block. */
  seoTitle:       string | null;
  seoDescription: string | null;
  content:     Block[];
  status:      BlogPostStatus;
  publishedAt: string | null;
  /** Set only while `status === 'scheduled'` — the future date it will go live, via a minute-tick backend cron (see SchedulerService#publishScheduledBlogPosts). */
  scheduledAt: string | null;
  tags:        string[];
  createdAt:   string;
  updatedAt:   string;
}

export interface BlogPostSummary {
  _id?:        string;
  translations?: BlogPostData['translations'];
  title:       string;
  slug:        string;
  coverImage:  string | null;
  excerpt:     string;
  tags:        string[];
  publishedAt: string | null;
  authorName?: string;
  /** Approved comments (list responses only). */
  commentCount?: number;
}

export interface PaginatedBlogPosts {
  blog:       { title: string; slug: string };
  /** Every blog of the store (for the blog tabs); missing on older API versions. */
  blogs?:     { title: string; slug: string }[];
  posts:      BlogPostSummary[];
  /** Every tag used by this blog's published posts; missing on older API versions. */
  tags?:      string[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface BlogData {
  _id: string;
  storeId: string;
  title: string;
  slug: string;
  commentsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BlogCommentStatus = 'pending' | 'approved' | 'spam';

export interface BlogCommentData {
  _id: string;
  storeId: string;
  blogPostId: string;
  authorName: string;
  authorEmail: string;
  body: string;
  status: BlogCommentStatus;
  createdAt: string;
}

// ── Blogs ────────────────────────────────────────────────────────────────────

export function apiListBlogs(storeId: string) {
  return client.get<never, ApiResponse<BlogData[]>>(ENDPOINTS.STORE_BLOG.BLOGS_LIST_CREATE(storeId));
}

export function apiCreateBlog(storeId: string, payload: { title: string; commentsEnabled?: boolean }) {
  return client.post<never, ApiResponse<BlogData>>(ENDPOINTS.STORE_BLOG.BLOGS_LIST_CREATE(storeId), payload);
}

export function apiUpdateBlog(storeId: string, blogId: string, payload: Partial<{ title: string; commentsEnabled: boolean }>) {
  return client.patch<never, ApiResponse<BlogData>>(ENDPOINTS.STORE_BLOG.BLOG_UPDATE_DELETE(storeId, blogId), payload);
}

export function apiDeleteBlog(storeId: string, blogId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.STORE_BLOG.BLOG_UPDATE_DELETE(storeId, blogId));
}

// ── Seller — posts ───────────────────────────────────────────────────────────

export function apiListBlogPosts(storeId: string, blogId?: string) {
  return client.get<never, ApiResponse<BlogPostData[]>>(ENDPOINTS.STORE_BLOG.LIST(storeId, blogId));
}

export function apiGetBlogPost(storeId: string, postId: string) {
  return client.get<never, ApiResponse<BlogPostData>>(ENDPOINTS.STORE_BLOG.GET(storeId, postId));
}

export function apiCreateBlogPost(storeId: string, payload: { title: string; slug: string; excerpt?: string; coverImage?: string; blogId?: string; authorName?: string; seoTitle?: string; seoDescription?: string }) {
  return client.post<never, ApiResponse<BlogPostData>>(ENDPOINTS.STORE_BLOG.CREATE(storeId), payload);
}

export function apiUpdateBlogPost(storeId: string, postId: string, payload: Partial<{ title: string; slug: string; excerpt: string; coverImage: string; tags: string[]; authorName: string; seoTitle: string; seoDescription: string }>) {
  return client.patch<never, ApiResponse<BlogPostData>>(ENDPOINTS.STORE_BLOG.UPDATE(storeId, postId), payload);
}

export function apiUpdateBlogContent(storeId: string, postId: string, content: Block[]) {
  return client.patch<never, ApiResponse<BlogPostData>>(ENDPOINTS.STORE_BLOG.UPDATE_CONTENT(storeId, postId), { content });
}

/** Omit `scheduledAt` (or pass a past date) to publish immediately, same as before — pass a future ISO date to schedule it instead. */
export function apiPublishBlogPost(storeId: string, postId: string, scheduledAt?: string | null) {
  return client.patch<never, ApiResponse<BlogPostData>>(ENDPOINTS.STORE_BLOG.PUBLISH(storeId, postId), scheduledAt ? { scheduledAt } : undefined);
}

export function apiUnpublishBlogPost(storeId: string, postId: string) {
  return client.patch<never, ApiResponse<BlogPostData>>(ENDPOINTS.STORE_BLOG.UNPUBLISH(storeId, postId));
}

export function apiDeleteBlogPost(storeId: string, postId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.STORE_BLOG.DELETE(storeId, postId));
}

// ── Seller — comment moderation ─────────────────────────────────────────────

export function apiListBlogComments(storeId: string, status?: BlogCommentStatus) {
  return client.get<never, ApiResponse<BlogCommentData[]>>(ENDPOINTS.STORE_BLOG.COMMENTS_LIST(storeId, status));
}

export function apiModerateBlogComment(storeId: string, commentId: string, status: BlogCommentStatus) {
  return client.patch<never, ApiResponse<BlogCommentData>>(ENDPOINTS.STORE_BLOG.COMMENT_MODERATE_DELETE(storeId, commentId), { status });
}

export function apiDeleteBlogComment(storeId: string, commentId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.STORE_BLOG.COMMENT_MODERATE_DELETE(storeId, commentId));
}

// ── Public ───────────────────────────────────────────────────────────────────

export function apiListPublicBlogPosts(storeId: string, blogSlug?: string, page = 1, limit = 10, tag?: string) {
  const base = ENDPOINTS.STORE_BLOG.PUBLIC_LIST(storeId, blogSlug);
  const sep = base.includes('?') ? '&' : '?';
  return client.get<never, ApiResponse<PaginatedBlogPosts>>(`${base}${sep}page=${page}&limit=${limit}${tag ? `&tag=${encodeURIComponent(tag)}` : ''}`)
    .then(res => (res.data?.posts ? { ...res, data: { ...res.data, posts: res.data.posts.map(localizeBlogPost) } } : res));
}

export function apiGetPublicBlogPost(storeId: string, slug: string) {
  return client.get<never, ApiResponse<BlogPostData & { commentsEnabled: boolean }>>(ENDPOINTS.STORE_BLOG.PUBLIC_POST(storeId, slug))
    .then(res => (res.data ? { ...res, data: localizeBlogPost(res.data) } : res));
}

export function apiListPublicBlogComments(storeId: string, postId: string) {
  return client.get<never, ApiResponse<{ authorName: string; body: string; createdAt: string }[]>>(ENDPOINTS.STORE_BLOG.PUBLIC_COMMENTS(storeId, postId));
}

export function apiSubmitPublicBlogComment(storeId: string, postId: string, payload: { authorName: string; authorEmail: string; body: string }) {
  return client.post<never, ApiResponse<{ status: string }>>(ENDPOINTS.STORE_BLOG.PUBLIC_COMMENTS(storeId, postId), payload);
}
