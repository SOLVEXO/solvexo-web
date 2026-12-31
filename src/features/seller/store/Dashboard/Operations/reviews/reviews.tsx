import { inStoreZone } from '@/utils/storeTimeZone';
import { can } from '@/hooks/auth/useCan';
import { useEffect, useState } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { StarRating, SearchInput, SkeletonBox, Card, Badge,
  Table, type TableColumn, ActionMenu, type ActionMenuItem,
  Modal, Button, FilterDropdown, TabBar, Select, Toggle } from '@/components/comman/ui';
import { Star, Flag, MessageSquare, Trash2, ImageIcon, Check, X as XIcon } from 'lucide-react';
import { reviewMediaSummary } from '@/features/storefront-themes/core/reviews/reviewMedia';
import {
  apiGetStoreReviews, apiReplyToReview, apiEditReply, apiFlagReview, apiUnflagReview, apiModerateDeleteReview,
  apiApproveReview, apiRejectReview, apiSetReviewShowOnSite,
  type StoreReviewEntry, type StoreReviewStats, type StoreReviewsQuery,
} from '@/api/services/rating';
import { CollectReviewsCard } from './CollectReviewsCard';
import { AutoReviewsCard } from './AutoReviewsCard';
import { ReviewsSiteCheck } from './ReviewsSiteCheck';

const AVATAR_PALETTE = ['#FDECEA:#C0392B', '#EAF3FB:#2156A8', '#EAF7EF:#1E7A3C', '#FFF4E5:#B36200', '#E5F4FB:#1A6A8A'];
function avatarStyle(name: string) {
  const idx = name.charCodeAt(0) % AVATAR_PALETTE.length;
  const [bg, color] = AVATAR_PALETTE[idx].split(':');
  return { bg, color };
}

const PER_PAGE = 10;

export function StoreReviews() {
  const { storeId, store } = useStoreWorkspace();
  const moderationEnabled = !!store?.reviewModerationEnabled;

  const [reviews, setReviews] = useState<StoreReviewEntry[]>([]);
  const [stats, setStats]     = useState<StoreReviewStats | null>(null);
  const [page, setPage]       = useState(1);
  const [total, setTotal]     = useState(0);
  const [ratingFilter, setRatingFilter] = useState('');
  const canManage = can('reviews.manage');
  const [replyStatusFilter, setReplyStatusFilter] = useState('');
  const [productIdFilter, setProductIdFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [onSiteOnly, setOnSiteOnly] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [onSiteBusyId, setOnSiteBusyId] = useState<string | null>(null);
  const [siteCheckKey, setSiteCheckKey] = useState(0);
  const [statusTab, setStatusTab] = useUrlTab<'all' | 'pending'>('all', { param: 'status', allowed: ['all', 'pending'] });
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const [replyingTo, setReplyingTo] = useState<StoreReviewEntry | null>(null);
  const [editingReplyOf, setEditingReplyOf] = useState<StoreReviewEntry | null>(null);
  const [actionError, setActionError] = useState('');
  const [deletingReview, setDeletingReview] = useState<StoreReviewEntry | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [moderatingId, setModeratingId] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string | number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  // The server searches, so wait until the seller stops typing.
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchText.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    apiGetStoreReviews(storeId, {
      page,
      rating: ratingFilter ? parseInt(ratingFilter) : undefined,
      productId: productIdFilter || undefined,
      replyStatus: (replyStatusFilter || undefined) as any,
      status: statusTab === 'pending' ? 'pending' : undefined,
      kind: (kindFilter || undefined) as StoreReviewsQuery['kind'],
      source: (sourceFilter || undefined) as StoreReviewsQuery['source'],
      showOnSite: onSiteOnly || undefined,
      search: search || undefined,
    })
      .then(res => {
        if (cancelled) return;
        setReviews(res.data.reviews ?? []);
        setStats(res.data.stats);
        setTotal(res.data.pagination.total);
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load reviews.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId, page, ratingFilter, replyStatusFilter, productIdFilter, kindFilter, sourceFilter, onSiteOnly, search, statusTab, refreshKey]);

  useEffect(() => { setSelectedKeys(new Set()); }, [page, ratingFilter, replyStatusFilter, productIdFilter, kindFilter, sourceFilter, onSiteOnly, search, statusTab]);

  // Reviews that come through the review link always wait for approval, even when the store never turned moderation on,
  // so the Pending tab and its bulk actions must show up whenever something is waiting.
  const showPendingTab = moderationEnabled || (stats?.pendingReviews ?? 0) > 0 || statusTab === 'pending';
  const productNames = new Map((stats?.reviewedProducts ?? []).map(p => [p.productId, p.name]));

  function reload() { setRefreshKey(k => k + 1); }

  async function handleApprove(r: StoreReviewEntry) {
    setActionError('');
    setModeratingId(r.reviewId);
    try { await apiApproveReview(r.reviewId); reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Failed to approve review.'); }
    finally { setModeratingId(null); }
  }

  async function handleReject(r: StoreReviewEntry) {
    setActionError('');
    setModeratingId(r.reviewId);
    try { await apiRejectReview(r.reviewId); reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Failed to reject review.'); }
    finally { setModeratingId(null); }
  }

  // Only ever meaningful for rows that are actually pending — a selection
  // mixing in already-published/rejected rows just quietly skips those
  // rather than erroring the whole batch.
  async function handleBulkModerate(ids: (string | number)[], action: 'approve' | 'reject') {
    setActionError('');
    setBulkBusy(true);
    const pendingIds = reviews.filter(r => r.status === 'pending' && ids.includes(r.reviewId)).map(r => r.reviewId);
    try {
      await Promise.allSettled(pendingIds.map(id => (action === 'approve' ? apiApproveReview(id) : apiRejectReview(id))));
      setSelectedKeys(new Set());
      reload();
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleShowOnSite(r: StoreReviewEntry, next: boolean) {
    setActionError('');
    setOnSiteBusyId(r.reviewId);
    setReviews(list => list.map(x => (x.reviewId === r.reviewId ? { ...x, showOnSite: next } : x)));
    try { await apiSetReviewShowOnSite(r.reviewId, next); if (next) setSiteCheckKey(k => k + 1); }
    catch (err) {
      setReviews(list => list.map(x => (x.reviewId === r.reviewId ? { ...x, showOnSite: !next } : x)));
      setActionError(err instanceof Error ? err.message : 'Could not change this review. Please try again.');
    }
    finally { setOnSiteBusyId(null); }
  }

  async function handleFlag(r: StoreReviewEntry) {
    setActionError('');
    try { await apiFlagReview(r.reviewId); reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Failed to flag review.'); }
  }

  async function handleUnflag(r: StoreReviewEntry) {
    setActionError('');
    try { await apiUnflagReview(r.reviewId); reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Failed to unflag review.'); }
  }

  async function confirmModerateDelete() {
    if (!deletingReview) return;
    setDeleteBusy(true);
    setActionError('');
    try {
      await apiModerateDeleteReview(deletingReview.reviewId);
      setDeletingReview(null);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove review.');
    } finally {
      setDeleteBusy(false);
    }
  }

  const columns: TableColumn<StoreReviewEntry>[] = [
    {
      key: 'sno', header: 'S.No', width: '56px',
      render: (_r, i) => <span className="text-[12px] text-slate">{(page - 1) * PER_PAGE + i + 1}</span>,
    },
    {
      key: 'customer', header: 'Customer', width: '220px',
      render: r => {
        const av = avatarStyle(r.customer.name);
        const initials = r.customer.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
        return (
          <div className="flex items-center gap-[10px]">
            <div className="w-8 h-8 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0" style={{ background: av.bg, color: av.color }}>
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-charcoal truncate">{r.customer.name}</p>
              {r.isVerifiedPurchase && <p className="text-[10px] text-success font-medium">Verified Purchase</p>}
              {r.source === 'link' && <p className="text-[10px] text-slate font-medium">Via review link</p>}
              {r.source !== 'product_page' && r.customer.email && <p className="text-[11px] text-slate truncate">{r.customer.email}</p>}
            </div>
          </div>
        );
      },
    },
    {
      key: 'rating', header: 'Rating', width: '110px',
      render: r => r.rating != null ? <StarRating value={r.rating} size={12} /> : <span className="text-slate text-[12px]">—</span>,
    },
    {
      key: 'review', header: 'Review',
      render: r => (
        <div className="max-w-[360px]">
          <p className="m-0 mb-0.5 text-[11px] font-medium text-slate truncate">
            {r.kind === 'store' ? 'About your store' : r.kind === 'service' ? (r.serviceName ?? 'Service review') : (productNames.get(r.productId ?? '') ?? 'Product review')}
          </p>
          {(r.comments ?? []).length > 0 ? (
            <p className="text-[13px] text-charcoal leading-[1.5] line-clamp-2">{r.comments[0].text}</p>
          ) : (
            <span className="text-[12px] text-slate italic">No comment</span>
          )}
          {(r.extraAnswers ?? []).map(a => (
            <p key={a.question} className="m-0 mt-1 text-[11.5px] text-slate"><span className="font-medium">{a.question}</span> {a.answer}</p>
          ))}
          {(r.media ?? []).length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate mt-1">
              <ImageIcon size={11} /> {reviewMediaSummary(r.media)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status', header: 'Status', width: '150px',
      render: r => (
        <div className="flex flex-wrap gap-1">
          {r.status === 'pending' && <Badge color="orange">Pending</Badge>}
          {r.status === 'rejected' && <Badge color="red">Rejected</Badge>}
          {r.isFlagged && <Badge color="red">Flagged</Badge>}
          {r.status === 'published' && (r.sellerReply ? <Badge color="green">Replied</Badge> : <Badge color="gray">Awaiting reply</Badge>)}
        </div>
      ),
    },
    {
      key: 'onsite', header: 'On website', width: '110px',
      render: r => r.status !== 'published'
        ? <span className="text-[11px] text-slate">After approval</span>
        : canManage
          ? <Toggle size="sm" checked={r.showOnSite} disabled={onSiteBusyId === r.reviewId} ariaLabel={`Show the review of ${r.customer.name} on your website`} onChange={v => handleShowOnSite(r, v)} />
          : <span className="text-[11px] text-slate">{r.showOnSite ? 'Shown' : 'Hidden'}</span>,
    },
    {
      key: 'createdAt', header: 'Date', width: '110px',
      render: r => <span className="text-[12px] text-slate">{new Date(r.createdAt).toLocaleDateString(undefined, inStoreZone(r.createdAt))}</span>,
    },
    {
      key: 'actions', header: '', align: 'right', width: '60px',
      render: r => {
        // Seeing reviews needs customers.view; replying / approving / hiding / removing needs reviews.manage.
        if (!canManage) return null;
        const moderationItems: ActionMenuItem[] = r.status === 'pending'
          ? [
              { label: 'Approve', icon: <Check size={13} />, onClick: () => handleApprove(r) },
              { label: 'Reject', icon: <XIcon size={13} />, danger: true, onClick: () => handleReject(r) },
            ]
          : [];
        const items: ActionMenuItem[] = [
          ...moderationItems,
          ...(r.sellerReply
            ? [{ label: 'Edit Reply', icon: <MessageSquare size={13} />, onClick: () => setEditingReplyOf(r) }]
            : [{ label: 'Reply', icon: <MessageSquare size={13} />, onClick: () => setReplyingTo(r) }]),
          r.isFlagged
            ? { label: 'Unflag', onClick: () => handleUnflag(r) }
            : { label: 'Flag Review', icon: <Flag size={13} />, onClick: () => handleFlag(r) },
          { label: 'Remove', icon: <Trash2 size={13} />, danger: true, onClick: () => { setDeletingReview(r); setActionError(''); } },
        ];
        return <ActionMenu items={items.map(item => ({ ...item, disabled: moderatingId === r.reviewId }))} />;
      },
    },
  ];

  return (
    <>
      <StorePageHeader
        title="Reviews & Reputation"
        subtitle="Monitor, respond to, and learn from customer feedback."
      />

      <div className="px-4 lg:px-7 pb-8 pt-5 flex flex-col gap-5">

        {actionError && (
          <div className="flex items-center justify-between gap-3 text-[13px] text-error bg-error-bg border border-error-border rounded-lg px-3 py-2">
            <span>{actionError}</span>
            <button onClick={() => setActionError('')} className="text-[11px] font-semibold text-error bg-transparent border-none cursor-pointer shrink-0">Dismiss</button>
          </div>
        )}

        {canManage && <ReviewsSiteCheck storeId={storeId} reloadKey={siteCheckKey} />}

        {/* ── Rating, insights and the review link share one row, wrapping on narrower screens ── */}
        <div className="flex flex-wrap items-stretch gap-4">

          {/* Rating Summary */}
          <Card className="flex-[1_1_230px]">
            {loading && !stats ? (
              <div className="flex flex-col gap-3">
                <SkeletonBox height={70} width="100%" rounded="8px" />
                <SkeletonBox height={90} width="100%" rounded="8px" />
              </div>
            ) : (
              <>
                <div className="text-center mb-5">
                  <p className="text-[48px] font-bold text-charcoal leading-none mb-1.5">{stats?.averageRating.toFixed(1) ?? '0.0'}</p>
                  <div className="mb-1.5 flex justify-center"><StarRating value={stats?.averageRating ?? 0} size={20} /></div>
                  <p className="text-xs text-slate">Based on {stats?.totalReviews ?? 0} reviews</p>
                </div>
                <div className="flex flex-col gap-2">
                  {(['5', '4', '3', '2', '1'] as const).map(star => (
                    <div key={star} className="flex items-center gap-2">
                      <span className="text-xs text-graphite w-7 shrink-0">{star} ★</span>
                      <div className="flex-1 h-1.5 rounded-[3px] bg-bone overflow-hidden">
                        <div className="h-full rounded-[3px] bg-brand-orange" style={{ width: stats?.ratingBreakdown[star] ?? '0%' }} />
                      </div>
                      <span className="text-[11px] text-slate w-7 text-right shrink-0">{stats?.ratingBreakdown[star] ?? '0%'}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>

          {/* Reputation Insights */}
          <Card className="flex-[1_1_300px]">
            <p className="text-[13px] font-semibold text-charcoal mb-3">Reputation Insights</p>
            {loading && !stats ? (
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 6 }).map((_, i) => <SkeletonBox key={i} height={58} rounded="10px" />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: stats?.responseRate ?? '0%',    label: 'Response Rate',      color: '#2D8A4E' },
                  { value: stats?.avgResponseTime ?? '—',  label: 'Avg Response Time',  color: '#1A72C2' },
                  { value: stats?.fiveStarRate ?? '0%',    label: '5-Star Rate',        color: '#2D8A4E' },
                  { value: String(stats?.reviewsThisMonth ?? 0), label: 'Reviews This Month', color: '#141413' },
                  { value: String(stats?.flaggedReviews ?? 0),   label: 'Flagged Reviews',    color: '#C08B1E' },
                  ...(showPendingTab
                    ? [{ value: String(stats?.pendingReviews ?? 0), label: 'Pending Approval', color: '#C08B1E' }]
                    : []),
                  { value: String(stats?.totalReviews ?? 0),     label: 'Total Reviews',      color: '#141413' },
                ].map(item => (
                  <div key={item.label} className="bg-cream rounded-[10px] px-3 py-2.5">
                    <p className="text-[19px] font-bold leading-[1.15]" style={{ color: item.color }}>{item.value}</p>
                    <p className="text-xs font-medium text-graphite mt-0.5">{item.label}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {canManage && (
            <div className="flex min-w-0 flex-[1_1_230px] flex-col [&>*]:flex-1">
              <CollectReviewsCard />
            </div>
          )}
        </div>

        {canManage && <AutoReviewsCard />}

        {/* ── Search and filters ── */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-[10px]">
          <SearchInput
            value={searchText}
            onChange={setSearchText}
            placeholder="Search reviews"
            aria-label="Search reviews by text, customer or product"
            className="w-full sm:w-[260px]"
          />
          <Select value={ratingFilter} onChange={e => { setRatingFilter(e.target.value); setPage(1); }} wrapperClassName="w-full sm:w-[150px]">
            <option value="">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </Select>
          <Select value={replyStatusFilter} onChange={e => { setReplyStatusFilter(e.target.value); setPage(1); }} wrapperClassName="w-full sm:w-[140px]">
            <option value="">All statuses</option>
            <option value="replied">Replied</option>
            <option value="unreplied">Unreplied</option>
            <option value="flagged">Flagged</option>
          </Select>
          <Select value={kindFilter} onChange={e => { setKindFilter(e.target.value); setPage(1); }} wrapperClassName="w-full sm:w-[160px]" aria-label="Type of review">
            <option value="">All types</option>
            <option value="product">Product reviews</option>
            <option value="store">Store reviews</option>
          </Select>
          <Select value={sourceFilter} onChange={e => { setSourceFilter(e.target.value); setPage(1); }} wrapperClassName="w-full sm:w-[170px]" aria-label="Where the review came from">
            <option value="">Any source</option>
            <option value="link">From a review link</option>
            <option value="product_page">From the store</option>
          </Select>
          <label className="flex items-center gap-2 text-[12.5px] text-graphite">
            <input type="checkbox" checked={onSiteOnly} onChange={e => { setOnSiteOnly(e.target.checked); setPage(1); }} /> Shown on website
          </label>
          {(stats?.reviewedProducts?.length ?? 0) > 0 && (
            <FilterDropdown
              placeholder="All Products"
              options={(stats?.reviewedProducts ?? []).map(p => ({ value: p.productId, label: p.name }))}
              value={productIdFilter}
              onChange={v => { setProductIdFilter(v); setPage(1); }}
              className="w-full sm:w-[180px]"
            />
          )}
        </div>

        {/* ── Reviews table ── */}
        <div className="bg-white border border-bone rounded-xl overflow-hidden">
          {showPendingTab && (
            <TabBar
              tabs={[
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending', count: stats?.pendingReviews ?? 0 },
              ]}
              active={statusTab}
              onChange={id => { setStatusTab(id as 'all' | 'pending'); setPage(1); }}
              className="px-5"
            />
          )}

          {error ? (
            <div className="flex items-center justify-between gap-3 p-5">
              <p role="alert" className="m-0 text-[13px] text-error">{error}</p>
              <Button variant="outline" onClick={reload}>Retry</Button>
            </div>
          ) : (
            <Table
            columns={columns}
            data={reviews}
            keyExtractor={r => r.reviewId}
            pagination={{ page, total, perPage: PER_PAGE, onChange: setPage, label: 'reviews' }}
            selectable={showPendingTab && canManage}
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
            bulkActions={keys => (
              <>
                <Button size="xs" variant="secondary" icon={<Check size={12} />} loading={bulkBusy} onClick={() => handleBulkModerate(Array.from(keys), 'approve')}>
                  Approve
                </Button>
                <Button size="xs" variant="danger" icon={<XIcon size={12} />} disabled={bulkBusy} onClick={() => handleBulkModerate(Array.from(keys), 'reject')}>
                  Reject
                </Button>
              </>
            )}
              loading={loading}
              emptyState={{
                icon: <Star size={28} className="text-brand-orange" />,
                title: 'No reviews found',
                description: 'Reviews matching your search and filters will show up here.',
              }}
            />
          )}
        </div>
      </div>

      {replyingTo && (
        <ReplyModal
          title="Reply to Review"
          initialText=""
          onClose={() => setReplyingTo(null)}
          onSubmit={async text => { await apiReplyToReview(replyingTo.reviewId, text); setReplyingTo(null); reload(); }}
        />
      )}

      {editingReplyOf?.sellerReply && (
        <ReplyModal
          title="Edit Reply"
          initialText={editingReplyOf.sellerReply.text}
          onClose={() => setEditingReplyOf(null)}
          onSubmit={async text => { await apiEditReply(editingReplyOf.reviewId, text); setEditingReplyOf(null); reload(); }}
        />
      )}

      {deletingReview && (
        <Modal title="Remove Review" onClose={() => setDeletingReview(null)} mobileSheet footer={
          <>
            <Button variant="ghost" onClick={() => setDeletingReview(null)} disabled={deleteBusy}>Cancel</Button>
            <Button variant="danger" onClick={confirmModerateDelete} loading={deleteBusy}>Remove Review</Button>
          </>
        }>
          <p className="text-[13px] text-charcoal leading-[1.6]">
            Remove this review from <strong>{deletingReview.customer.name}</strong> permanently? This cannot be undone.
          </p>
          {actionError && <p className="text-[12px] text-error mt-2">{actionError}</p>}
        </Modal>
      )}
    </>
  );
}

function ReplyModal({
  title, initialText, onClose, onSubmit,
}: {
  title: string;
  initialText: string;
  onClose: () => void;
  onSubmit: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState(initialText);
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  async function submit() {
    if (!text.trim()) { setError('Reply cannot be empty.'); return; }
    setError('');
    setSaving(true);
    try {
      await onSubmit(text.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save reply.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/50 sm:p-4">
      <div className="w-full max-w-[420px] max-h-[86dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl pb-[env(safe-area-inset-bottom)] sm:pb-0">
        <div className="px-5 py-4 border-b border-bone">
          <p className="text-[15px] font-bold text-charcoal">{title}</p>
        </div>
        <div className="px-5 py-4">
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={4}
            placeholder="Write your reply…"
            className="w-full border border-bone rounded-lg px-3 py-2 text-[13px] text-charcoal outline-none box-border resize-vertical mb-3"
          />
          {error && <p className="text-[12px] text-error mb-3">{error}</p>}
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-[9px] bg-white border border-bone rounded-lg text-[13px] text-graphite cursor-pointer">
              Cancel
            </button>
            <button onClick={submit} disabled={saving} className="flex-1 py-[9px] bg-brand-orange border-0 rounded-lg text-[13px] font-semibold text-white cursor-pointer disabled:opacity-50">
              {saving ? 'Saving…' : 'Submit'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
