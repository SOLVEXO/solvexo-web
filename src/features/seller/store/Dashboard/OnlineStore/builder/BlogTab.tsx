import { inStoreZone, fromStoreInput } from '@/utils/storeTimeZone';
import { useState, useEffect, useCallback } from 'react';
import { Plus, FileText, Trash2, Eye, EyeOff, Loader2, CalendarClock, MessageSquare, Check, Ban, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { Modal, Button, Field, ImageUpload, DateTimePickerModal, Toggle } from '@/components/comman/ui';
import { MetafieldsEditor } from '../customize/MetafieldsEditor';
import {
  apiListBlogPosts, apiCreateBlogPost, apiUpdateBlogPost, apiUpdateBlogContent,
  apiPublishBlogPost, apiUnpublishBlogPost, apiDeleteBlogPost,
  apiListBlogs, apiCreateBlog, apiUpdateBlog,
  apiListBlogComments, apiModerateBlogComment, apiDeleteBlogComment, apiDeleteBlog,
  type BlogPostData, type BlogData, type BlogCommentData, type BlogCommentStatus,
} from '@/api/services/storeBlog';
import type { Block } from '@/api/services/storefrontTypes';
import { BlogBlockEditor } from './BlogBlockEditor';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from '@/contexts/ToastContext';

const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none';
const ta  = `${inp} resize-y min-h-[70px]`;

function slugify(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
}

export function BlogTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [blogs, setBlogs] = useState<BlogData[]>([]);
  const [activeBlogId, setActiveBlogId] = useState<string | null>(null);
  const [showBlogPicker, setShowBlogPicker] = useState(false);
  // Rename / delete the open blog (Shopify: Blog posts → Manage blogs).
  const [renameBlogTitle, setRenameBlogTitle] = useState<string | null>(null);
  const [confirmDeleteBlog, setConfirmDeleteBlog] = useState(false);
  const [blogBusy, setBlogBusy] = useState(false);
  const [showNewBlog, setShowNewBlog] = useState(false);
  const [newBlogTitle, setNewBlogTitle] = useState('');
  const [creatingBlog, setCreatingBlog] = useState(false);
  const [showComments, setShowComments] = useState(false);

  const [posts, setPosts] = useState<BlogPostData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const activeBlog = blogs.find(b => b._id === activeBlogId) ?? null;
  const selected = posts.find(p => p._id === selectedId) ?? null;
  const [content, setContent] = useState<Block[]>([]);

  useEffect(() => {
    apiListBlogs(storeId).then(res => {
      setBlogs(res.data);
      setActiveBlogId(prev => prev ?? res.data[0]?._id ?? null);
    }).catch(err => toast.error(err instanceof Error ? err.message : 'Could not load your blogs. Refresh to try again.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  const load = useCallback(() => {
    if (!activeBlogId) { setLoading(false); return; }
    setLoading(true);
    apiListBlogPosts(storeId, activeBlogId)
      .then(res => setPosts(res.data))
      .catch(err => toast.error(err instanceof Error ? err.message : 'Could not load posts. Refresh to try again.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, activeBlogId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setContent(selected?.content ?? []); }, [selected?._id]);
  useEffect(() => { setSelectedId(null); }, [activeBlogId]);

  const handleCreateBlog = async () => {
    if (!newBlogTitle.trim()) return;
    setCreatingBlog(true);
    try {
      const res = await apiCreateBlog(storeId, { title: newBlogTitle.trim() });
      setBlogs(prev => [...prev, res.data]);
      setActiveBlogId(res.data._id);
      setShowNewBlog(false);
      setNewBlogTitle('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create the blog.');
    } finally {
      setCreatingBlog(false);
    }
  };

  const flash = (ok: boolean, text: string) => { setMessage({ ok, text }); setTimeout(() => setMessage(null), 3000); };

  const handleCreate = async () => {
    setCreateError('');
    if (!title.trim() || !slug.trim()) { setCreateError('Title and slug are required.'); return; }
    setCreating(true);
    try {
      const res = await apiCreateBlogPost(storeId, { title: title.trim(), slug: slug.trim(), blogId: activeBlogId ?? undefined });
      setPosts(prev => [res.data, ...prev]);
      setSelectedId(res.data._id);
      setShowCreate(false);
      setTitle(''); setSlug('');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create post.');
    } finally {
      setCreating(false);
    }
  };

  // `handleDelete` only opens the confirm dialog — the actual API call
  // happens in `confirmDeletePost` once the seller explicitly confirms.
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingPost, setDeletingPost] = useState(false);
  const [pendingRemoveBlockIndex, setPendingRemoveBlockIndex] = useState<number | null>(null);

  const confirmDeletePost = async () => {
    if (!pendingDeleteId) return;
    setDeletingPost(true);
    try {
      await apiDeleteBlogPost(storeId, pendingDeleteId);
      setPosts(prev => prev.filter(p => p._id !== pendingDeleteId));
      if (selectedId === pendingDeleteId) setSelectedId(null);
      setPendingDeleteId(null);
      toast.success('Post deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete this post.');
    } finally {
      setDeletingPost(false);
    }
  };

  const handleSaveMeta = async (patch: Partial<{ title: string; excerpt: string; coverImage: string; authorName: string; seoTitle: string; seoDescription: string; tags: string[]; slug: string }>) => {
    if (!selected) return;
    try {
      const res = await apiUpdateBlogPost(storeId, selected._id, patch);
      setPosts(prev => prev.map(p => p._id === res.data._id ? res.data : p));
    } catch (err: unknown) {
      flash(false, err instanceof Error ? err.message : 'Failed to save changes.');
    }
  };

  const handleSaveContent = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await apiUpdateBlogContent(storeId, selected._id, content);
      setPosts(prev => prev.map(p => p._id === res.data._id ? res.data : p));
      flash(true, 'Saved.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const handleTogglePublish = async (scheduledAt?: string) => {
    if (!selected) return;
    setSaving(true);
    try {
      // Publishing must publish what is on screen, so save the unsaved text first.
      if (selected.status !== 'published' && selected.status !== 'scheduled') {
        await apiUpdateBlogContent(storeId, selected._id, content);
      }
      const res = selected.status === 'published' || selected.status === 'scheduled'
        ? await apiUnpublishBlogPost(storeId, selected._id)
        : await apiPublishBlogPost(storeId, selected._id, scheduledAt);
      setPosts(prev => prev.map(p => p._id === res.data._id ? res.data : p));
      flash(true, res.data.status === 'published' ? 'Post published.' : res.data.status === 'scheduled' ? 'Post scheduled.' : 'Post unpublished.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Could not update this post.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">
      <div className="bg-white border border-bone rounded-xl p-3 flex flex-col gap-1">
        <div className="relative mb-1">
          <button onClick={() => setShowBlogPicker(o => !o)} className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-bold text-charcoal bg-cream border border-bone cursor-pointer">
            <span className="truncate">{activeBlog?.title ?? 'Select a blog'}</span>
            <ChevronDown size={13} />
          </button>
          {showBlogPicker && (
            <div className="absolute z-10 top-full mt-1 w-full bg-white border border-bone rounded-lg shadow-lg py-1">
              {blogs.map(b => (
                <button key={b._id} type="button" onClick={() => { setActiveBlogId(b._id); setShowBlogPicker(false); }}
                  className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-cream border-none bg-transparent cursor-pointer">
                  {b.title}
                </button>
              ))}
              <button type="button" onClick={() => { setShowBlogPicker(false); setShowNewBlog(true); }}
                className="w-full text-left px-3 py-2 text-[12.5px] font-semibold text-brand-orange hover:bg-cream border-none bg-transparent cursor-pointer flex items-center gap-1.5">
                <Plus size={12} /> New blog
              </button>
            </div>
          )}
        </div>
        <button onClick={() => setShowComments(true)} className="flex items-center gap-2 px-3 py-2 mb-1 rounded-lg text-[12.5px] font-medium text-charcoal bg-transparent border border-bone cursor-pointer hover:bg-cream">
          <MessageSquare size={13} /> Comments
        </button>
        {activeBlog && (
          <div className="flex items-center gap-3 px-1 mb-1">
            <button type="button" onClick={() => setRenameBlogTitle(activeBlog.title)} className="text-[11.5px] font-semibold text-charcoal bg-transparent border-none cursor-pointer p-0 hover:underline">Rename blog</button>
            <button type="button" onClick={() => setConfirmDeleteBlog(true)} className="text-[11.5px] font-semibold text-error bg-transparent border-none cursor-pointer p-0 hover:underline">Delete blog</button>
          </div>
        )}
        {activeBlog && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 mb-1 rounded-lg border border-bone bg-cream/60">
            <span className="text-[11.5px] text-charcoal">Allow comments</span>
            <Toggle checked={activeBlog.commentsEnabled} ariaLabel="Allow comments on this blog" onChange={v => {
              apiUpdateBlog(storeId, activeBlog._id, { commentsEnabled: v }).then(res => setBlogs(prev => prev.map(b => b._id === res.data._id ? res.data : b))).catch(err => toast.error(err instanceof Error ? err.message : 'Could not update comments setting.'));
            }} />
          </div>
        )}

        {loading ? <p className="text-[12px] text-slate p-2">Loading…</p> : posts.map(post => (
          <div key={post._id} className={clsx('group flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium', selectedId === post._id ? 'bg-brand-pale-orange text-brand-deep-orange' : 'text-charcoal hover:bg-cream')}>
            <button onClick={() => setSelectedId(post._id)} className="flex-1 min-w-0 flex items-center gap-2 bg-transparent border-none cursor-pointer text-left p-0">
              <FileText size={14} className="shrink-0" /> <span className="truncate">{post.title}</span>
            </button>
            <span className={clsx('text-[10px] px-[6px] py-[1px] rounded-full shrink-0', post.status === 'published' ? 'bg-success-bg text-success' : post.status === 'scheduled' ? 'bg-brand-pale-orange text-brand-deep-orange' : 'bg-bone text-slate')}>{post.status}</span>
            <button onClick={() => setPendingDeleteId(post._id)} aria-label={`Delete ${post.title}`} className="shrink-0 opacity-0 group-hover:opacity-100 text-error bg-transparent border-none cursor-pointer p-1"><Trash2 size={13} /></button>
          </div>
        ))}
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer hover:bg-brand-pale-orange/40">
          <Plus size={14} /> New Post
        </button>
      </div>

      <div className="flex flex-col gap-3 min-w-0">
        {message && <p className={clsx('text-[12px] font-semibold', message.ok ? 'text-success' : 'text-error')}>{message.text}</p>}
        {selected ? (
          <>
            <div className="bg-white border border-bone rounded-xl p-4 flex flex-col gap-3">
              <Field label="Title"><input key={`${selected._id}-title`} className={inp} maxLength={500} defaultValue={selected.title} onBlur={e => handleSaveMeta({ title: e.target.value })} /></Field>
              <Field label="Excerpt"><textarea key={`${selected._id}-excerpt`} className={ta} maxLength={2000} defaultValue={selected.excerpt} onBlur={e => handleSaveMeta({ excerpt: e.target.value })} /></Field>
              <Field label="Cover image"><ImageUpload value={selected.coverImage ? [selected.coverImage] : []} onChange={urls => handleSaveMeta({ coverImage: urls[0] ?? '' })} maxFiles={1} storeId={storeId} /></Field>
              <Field label="Author" hint="Shown as the byline on the published article.">
                <input key={selected._id} className={inp} maxLength={500} defaultValue={selected.authorName} onBlur={e => handleSaveMeta({ authorName: e.target.value })} placeholder="Your name" />
              </Field>
              <Field label="Tags" hint="Separate with commas. Shown under the post title.">
                <input key={`${selected._id}-tags`} className={inp} defaultValue={(selected.tags ?? []).join(', ')} placeholder="news, how-to"
                  onBlur={e => handleSaveMeta({ tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean).slice(0, 10) })} />
              </Field>
              <Field label="URL handle" hint="Changing it changes the post's link.">
                <input key={`${selected._id}-slug`} className={inp} maxLength={100} defaultValue={selected.slug}
                  onBlur={e => { const v = slugify(e.target.value); if (v && v !== selected.slug) handleSaveMeta({ slug: v }); else e.target.value = selected.slug; }} />
              </Field>
            </div>

            <div className="bg-white border border-bone rounded-xl p-4 flex flex-col gap-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate">Search engine listing</p>
              <Field label="Page title" hint="Defaults to the post's own title.">
                <input key={`${selected._id}-seoTitle`} className={inp} maxLength={70} defaultValue={selected.seoTitle ?? ''} onBlur={e => handleSaveMeta({ seoTitle: e.target.value })} placeholder={selected.title} />
              </Field>
              <Field label="Meta description" hint="Defaults to the post's excerpt.">
                <textarea key={`${selected._id}-seoDescription`} className={ta} maxLength={320} defaultValue={selected.seoDescription ?? ''} onBlur={e => handleSaveMeta({ seoDescription: e.target.value })} placeholder={selected.excerpt || 'Briefly describe this post for search engines...'} />
              </Field>
            </div>

            {/* Phase 9 — Dynamic Sources: lets a seller set this real post's
               own custom field values, so the Blog Article template's
               bound paragraph/heading has something real to resolve. */}
            <MetafieldsEditor storeId={storeId} ownerResource="article" ownerId={selected._id} />

            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-slate">Content</p>
              <div className="flex items-center gap-2">
                {selected.status === 'draft' && (
                  <button onClick={() => setShowScheduleModal(true)} disabled={saving} className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg text-[12px] font-semibold border border-bone bg-white text-charcoal hover:bg-cream cursor-pointer">
                    <CalendarClock size={13} /> Schedule
                  </button>
                )}
                {selected.status === 'scheduled' && selected.scheduledAt && (
                  <span className="text-[11.5px] text-slate">
                    Publishing {new Date(selected.scheduledAt).toLocaleString('en-US', inStoreZone(selected.scheduledAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}
                  </span>
                )}
                <button onClick={() => handleTogglePublish()} disabled={saving} className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg text-[12px] font-semibold border border-bone bg-white text-charcoal hover:bg-cream cursor-pointer">
                  {selected.status === 'published' || selected.status === 'scheduled' ? <><EyeOff size={13} /> {selected.status === 'scheduled' ? 'Cancel Schedule' : 'Unpublish'}</> : <><Eye size={13} /> Publish Now</>}
                </button>
                <button onClick={handleSaveContent} disabled={saving} className="flex items-center gap-1.5 px-4 py-[7px] rounded-lg text-[12px] font-bold text-white border-none cursor-pointer" style={{ background: '#D97757' }}>
                  {saving ? <Loader2 size={13} className="animate-spin" /> : null} Save Content
                </button>
              </div>
            </div>

            <BlogBlockEditor content={content} onChange={setContent} onRequestRemove={setPendingRemoveBlockIndex} storeId={storeId} />
          </>
        ) : (
          <p className="text-[13px] text-slate">Select or create a post to start writing.</p>
        )}
      </div>

      {showNewBlog && (
        <Modal title="New Blog" onClose={() => setShowNewBlog(false)} footer={
          <>
            <Button variant="ghost" onClick={() => setShowNewBlog(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreateBlog} loading={creatingBlog}>Create Blog</Button>
          </>
        }>
          <Field label="Blog title" required>
            <input className={inp} value={newBlogTitle} onChange={e => setNewBlogTitle(e.target.value)} placeholder="News, Recipes, Behind the Scenes…" />
          </Field>
        </Modal>
      )}

      {renameBlogTitle !== null && activeBlog && (
        <Modal title="Rename blog" onClose={() => setRenameBlogTitle(null)}>
          <Field label="Blog title"><input value={renameBlogTitle} maxLength={80} onChange={e => setRenameBlogTitle(e.target.value)} className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg" /></Field>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setRenameBlogTitle(null)}>Cancel</Button>
            <Button loading={blogBusy} disabled={!renameBlogTitle.trim()} onClick={async () => {
              setBlogBusy(true);
              try {
                const res = await apiUpdateBlog(storeId, activeBlog._id, { title: renameBlogTitle.trim() });
                setBlogs(prev => prev.map(b => b._id === res.data._id ? res.data : b));
                setRenameBlogTitle(null);
                toast.success('Blog renamed.');
              } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not rename the blog.'); }
              finally { setBlogBusy(false); }
            }}>Save</Button>
          </div>
        </Modal>
      )}
      {confirmDeleteBlog && activeBlog && (
        <ConfirmDialog title="Delete this blog?" message={`"${activeBlog.title}" will be removed from your storefront. A blog can only be deleted once it has no posts — delete or move its posts first.`} loading={blogBusy}
          onCancel={() => setConfirmDeleteBlog(false)}
          onConfirm={async () => {
            setBlogBusy(true);
            try {
              await apiDeleteBlog(storeId, activeBlog._id);
              const rest = blogs.filter(b => b._id !== activeBlog._id);
              setBlogs(rest);
              setActiveBlogId(rest[0]?._id ?? null);
              setConfirmDeleteBlog(false);
              toast.success('Blog deleted.');
            } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not delete the blog.'); }
            finally { setBlogBusy(false); }
          }} />
      )}
      {showComments && <CommentsModal storeId={storeId} onClose={() => setShowComments(false)} />}

      {showCreate && (
        <Modal title="New Post" width={640} onClose={() => setShowCreate(false)} footer={
          <>
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreate} loading={creating}>Create Post</Button>
          </>
        }>
          <Field label="Title" required>
            <input className={inp} value={title} onChange={e => { setTitle(e.target.value); setSlug(slugify(e.target.value)); }} placeholder="My first update" />
          </Field>
          <Field label="URL slug" required hint="Will be served at yourstore/blog/this-slug">
            <input className={inp} value={slug} onChange={e => setSlug(slugify(e.target.value))} placeholder="my-first-update" />
          </Field>
          {createError && <p className="text-[12px] text-error mt-1">{createError}</p>}
        </Modal>
      )}

      {pendingDeleteId && (
        <ConfirmDialog
          title="Delete post"
          message="This post will be permanently deleted. This cannot be undone."
          confirmLabel="Delete Post"
          loading={deletingPost}
          onCancel={() => setPendingDeleteId(null)}
          onConfirm={confirmDeletePost}
        />
      )}

      {showScheduleModal && (
        <DateTimePickerModal
          value=""
          onChange={typed => { setShowScheduleModal(false); handleTogglePublish(fromStoreInput(typed) || undefined); }}
          onClose={() => setShowScheduleModal(false)}
        />
      )}

      {pendingRemoveBlockIndex !== null && (
        <ConfirmDialog
          title="Remove block"
          message="This content block will be removed from the post. This cannot be undone."
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveBlockIndex(null)}
          onConfirm={() => {
            setContent(content.filter((_, j) => j !== pendingRemoveBlockIndex));
            setPendingRemoveBlockIndex(null);
          }}
        />
      )}
    </div>
  );
}

const COMMENT_STATUS_FILTERS: (BlogCommentStatus | 'all')[] = ['all', 'pending', 'approved', 'spam'];

function CommentsModal({ storeId, onClose }: { storeId: string; onClose: () => void }) {
  const [comments, setComments] = useState<BlogCommentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<BlogCommentStatus | 'all'>('pending');
  const toast = useToast();

  const load = useCallback(() => {
    setLoading(true);
    apiListBlogComments(storeId, statusFilter === 'all' ? undefined : statusFilter)
      .then(res => setComments(res.data))
      .catch(err => toast.error(err instanceof Error ? err.message : 'Could not load comments.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const moderate = async (id: string, status: BlogCommentStatus) => {
    try {
      await apiModerateBlogComment(storeId, id, status);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update this comment.');
    }
  };
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const remove = (id: string) => setPendingRemoveId(id);
  const confirmRemove = async () => {
    if (!pendingRemoveId) return;
    setRemoving(true);
    try {
      await apiDeleteBlogComment(storeId, pendingRemoveId);
      setPendingRemoveId(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete this comment.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Modal title="Blog Comments" width={720} onClose={onClose}>
      <div className="flex gap-1 mb-3">
        {COMMENT_STATUS_FILTERS.map(s => (
          <button key={s} type="button" onClick={() => setStatusFilter(s)}
            className={clsx('px-3 py-1.5 rounded-lg text-[11.5px] font-semibold border cursor-pointer', statusFilter === s ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-slate')}>
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>
      <div className="max-h-[420px] overflow-y-auto flex flex-col gap-2">
        {loading ? (
          <p className="text-[12.5px] text-slate py-4 text-center">Loading…</p>
        ) : comments.length === 0 ? (
          <p className="text-[12.5px] text-slate py-4 text-center">No comments here.</p>
        ) : comments.map(c => (
          <div key={c._id} className="border border-bone rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[12.5px] font-semibold text-charcoal">{c.authorName} <span className="text-slate font-normal">· {c.authorEmail}</span></p>
              <span className={clsx('text-[10px] px-[6px] py-[1px] rounded-full', c.status === 'approved' ? 'bg-success-bg text-success' : c.status === 'spam' ? 'bg-error-bg text-error' : 'bg-bone text-slate')}>{c.status}</span>
            </div>
            <p className="text-[12.5px] text-charcoal mb-2 whitespace-pre-wrap">{c.body}</p>
            <div className="flex items-center gap-2">
              {c.status !== 'approved' && (
                <button onClick={() => moderate(c._id, 'approved')} className="flex items-center gap-1 text-[11px] font-semibold text-success bg-transparent border-none cursor-pointer"><Check size={12} /> Approve</button>
              )}
              {c.status !== 'spam' && (
                <button onClick={() => moderate(c._id, 'spam')} className="flex items-center gap-1 text-[11px] font-semibold text-error bg-transparent border-none cursor-pointer"><Ban size={12} /> Spam</button>
              )}
              <button onClick={() => remove(c._id)} className="flex items-center gap-1 text-[11px] font-semibold text-slate bg-transparent border-none cursor-pointer"><Trash2 size={12} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
      {pendingRemoveId && (
        <ConfirmDialog title="Delete this comment?" message="The comment is removed from your blog. This cannot be undone." onConfirm={confirmRemove} onCancel={() => setPendingRemoveId(null)} loading={removing} />
      )}
    </Modal>
  );
}
