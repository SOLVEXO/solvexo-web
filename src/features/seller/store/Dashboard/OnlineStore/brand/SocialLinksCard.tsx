import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { Select } from '@/components/comman/ui';
import { apiUpdateStoreFooter } from '@/api/services/storeTheme';
import type { Block } from '@/api/services/storefrontTypes';
import { SocialIcon } from '@/features/storefront-themes/navigation/FooterParts';
import { ChromeIcon } from '@/features/storefront/chrome/ChromeIcon';
import { SocialIconField } from '../builder/SchemaForm';

const PLATFORMS: { value: string; label: string; placeholder: string }[] = [
  { value: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourbrand' },
  { value: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourbrand' },
  { value: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourbrand' },
  { value: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourbrand' },
  { value: 'x', label: 'X (Twitter)', placeholder: 'https://x.com/yourbrand' },
  { value: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/yourbrand' },
  { value: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/923001234567' },
];

/** `custom` = any other site: the seller picks its icon (brand library or own upload) and names it. Those extras apply to `custom` only. */
type Row = { platform: string; url: string; icon?: string; iconPath?: string; iconUrl?: string; label?: string };

const isSocial = (b: Block) => b.type === 'social_link';
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const toRows = (blocks: Block[]): Row[] => blocks.filter(isSocial).map(b => {
  const platform = String(b.settings?.platform ?? 'instagram');
  const base: Row = { platform, url: String(b.settings?.url ?? '') };
  return platform === 'custom'
    ? { ...base, icon: str(b.settings?.icon), iconPath: str(b.settings?.iconPath), iconUrl: str(b.settings?.iconUrl), label: str(b.settings?.label) }
    : base;
});
const KEYS: (keyof Row)[] = ['platform', 'url', 'icon', 'iconPath', 'iconUrl', 'label'];
const sameRows = (a: Row[], b: Row[]) => a.length === b.length && a.every((r, i) => KEYS.every(k => (r[k] ?? '') === (b[i][k] ?? '')));
const noIcon = (r: Row) => r.platform === 'custom' && r.url.trim() !== '' && !r.iconPath && !r.iconUrl;
/** What gets saved for one row: only the fields that matter for its platform. */
const toSettings = (r: Row): Record<string, string> => (r.platform === 'custom'
  ? { platform: 'custom', url: r.url.trim(), icon: r.icon ?? '', iconPath: r.iconPath ?? '', iconUrl: r.iconUrl ?? '', label: (r.label ?? '').trim() }
  : { platform: r.platform, url: r.url.trim() });
const validUrl = (u: string) => /^https?:\/\/\S+\.\S+/i.test(u.trim());

/**
 * The store's social media links (the icons in the footer). They live in the footer, so this card
 * only edits the footer's social_link blocks and leaves every other footer block untouched.
 * Saves to the draft, like the rest of the Brand Kit.
 */
export function SocialLinksCard({ storeId, installedId, blocks, onSaved }: {
  storeId: string; installedId: string; blocks: Block[]; onSaved?: (blocks: Block[]) => void;
}) {
  const toast = useToast();
  const [base, setBase] = useState<Block[]>(blocks);
  const [saved, setSaved] = useState<Row[]>(() => toRows(blocks));
  const [rows, setRows] = useState<Row[]>(() => toRows(blocks));
  const [saving, setSaving] = useState(false);

  const dirty = !sameRows(rows, saved);
  const bad = rows.some(r => (r.url.trim() !== '' && !validUrl(r.url)) || noIcon(r));
  const set = (i: number, patch: Partial<Row>) => setRows(rs => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));

  const save = async () => {
    setSaving(true);
    try {
      const clean = rows.filter(r => r.url.trim() !== '').map(r => ({ ...r, url: r.url.trim() }));
      const others = base.filter(b => !isSocial(b));
      const next: Block[] = [...others, ...clean.map(r => ({ type: 'social_link', settings: toSettings(r) }))];
      const res = await apiUpdateStoreFooter(storeId, next, undefined, installedId);
      const footer = (res.data as unknown as { draft?: { footer?: { blocks?: Block[] } } })?.draft?.footer?.blocks ?? next;
      setBase(footer);
      const norm = clean.map(r => toSettings(r) as Row);
      setSaved(norm);
      setRows(norm);
      onSaved?.(footer);
      toast.success('Social links saved to your draft.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save your social links.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 && <p className="m-0 text-[12.5px] text-slate">No social links yet. Add the pages you want shown as icons in your footer.</p>}
      {rows.map((r, i) => {
        const ph = PLATFORMS.find(p => p.value === r.platform)?.placeholder ?? 'https://';
        const custom = r.platform === 'custom';
        const invalid = r.url.trim() !== '' && !validUrl(r.url);
        return (
          <div key={i} className="grid grid-cols-[150px_minmax(0,1fr)_auto] max-sm:grid-cols-[minmax(0,1fr)_auto] gap-2 items-start">
            <div className="max-sm:col-span-2">
              <Select
                aria-label="Platform" value={r.platform} onChange={e => set(i, { platform: e.target.value })}
                options={[
                  ...PLATFORMS.map(p => ({ value: p.value, label: p.label, icon: <SocialIcon platform={p.value} size={14} /> })),
                  { value: 'custom', label: 'Other (any icon, any link)', icon: <ChromeIcon icon="link" size={14} /> },
                ]}
              />
            </div>
            <div className="min-w-0">
              <input
                aria-label={`${r.platform === 'custom' ? (r.label || 'custom') : r.platform} link`} aria-invalid={invalid} value={r.url} placeholder={ph}
                onChange={e => set(i, { url: e.target.value })}
                className={`w-full min-h-[40px] rounded-lg border bg-white px-3 text-[13px] text-charcoal ${invalid ? 'border-[#B3413A]' : 'border-bone'}`}
              />
              {invalid && <span className="block mt-1 text-[11.5px] text-[#B3413A]">Start with https:// and use a full link.</span>}
            </div>
            <button type="button" aria-label="Remove link" onClick={() => setRows(rs => rs.filter((_, k) => k !== i))}
              className="min-h-[40px] px-2 rounded-lg border border-bone bg-white text-slate cursor-pointer"><Trash2 size={15} aria-hidden /></button>
            {custom && (
              <div className="col-span-full flex flex-col gap-2.5 rounded-lg border border-bone bg-cream p-3">
                <SocialIconField settings={r} set={patch => set(i, patch as Partial<Row>)} storeId={storeId} />
                <input
                  aria-label="Name" value={r.label ?? ''} maxLength={40} placeholder="Name, e.g. Snapchat or My blog"
                  onChange={e => set(i, { label: e.target.value })}
                  className="w-full min-h-[40px] rounded-lg border border-bone bg-white px-3 text-[13px] text-charcoal"
                />
                {noIcon(r) && <span className="text-[11.5px] text-[#B3413A]">Pick an icon or upload one, otherwise this link cannot be saved.</span>}
              </div>
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" onClick={() => setRows(rs => [...rs, { platform: PLATFORMS.find(p => !rs.some(r => r.platform === p.value))?.value ?? 'instagram', url: '' }])}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-bone bg-white text-[12.5px] font-semibold text-charcoal cursor-pointer">
          <Plus size={14} aria-hidden /> Add link
        </button>
        <button type="button" disabled={!dirty || bad || saving} onClick={() => void save()}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-bold text-white border-none cursor-pointer disabled:opacity-50" style={{ background: '#D97757' }}>
          {saving && <Loader2 size={14} className="animate-spin" aria-hidden />} Save links
        </button>
        {dirty && <span className="text-[12px] text-[#B45309] font-semibold">Unsaved links</span>}
      </div>
    </div>
  );
}
