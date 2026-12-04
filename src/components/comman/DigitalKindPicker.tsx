import type { DigitalKind } from '@/api/services/store';

export const DIGITAL_KIND_OPTIONS: { id: DigitalKind; title: string; desc: string }[] = [
  { id: 'ebooks_printables', title: 'E-books & printables', desc: 'PDFs, guides, planners, worksheets, printable art' },
  { id: 'templates_design', title: 'Templates & design files', desc: 'Canva / Notion / Excel / Figma templates, graphics, fonts' },
  { id: 'media', title: 'Music, video & photos', desc: 'Beats, sound effects, stock photos, presets, video files' },
  { id: 'software', title: 'Software & plugins', desc: 'Apps, scripts, plugins with a license key per buyer' },
  { id: 'courses', title: 'Online courses', desc: 'Lessons, quizzes and certificates' },
  { id: 'memberships', title: 'Memberships & subscriptions', desc: 'Paid access to a members-only library' },
  { id: 'keys_vouchers', title: 'Game keys & voucher codes', desc: 'Sell from a stock of keys you already have' },
];

export const DIGITAL_KIND_LABELS: Record<DigitalKind, string> = Object.fromEntries(DIGITAL_KIND_OPTIONS.map(o => [o.id, o.title])) as Record<DigitalKind, string>;

/**
 * "What kind of digital products?" Multi-select used in onboarding and in Settings -> Product types.
 * Guidance only: it orders the setup checklist and the Digital page tabs, it never limits what the seller can sell.
 */
export function DigitalKindPicker({ value, onChange, disabled }: { value: DigitalKind[]; onChange: (v: DigitalKind[]) => void; disabled?: boolean }) {
  const toggle = (id: DigitalKind) => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  return (
    <div role="group" aria-label="Kinds of digital products" className="grid gap-2.5 sm:grid-cols-2">
      {DIGITAL_KIND_OPTIONS.map(o => {
        const on = value.includes(o.id);
        return (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border-2 px-3.5 py-3 transition-colors ${on ? 'border-brand-orange bg-brand-pale-orange/40' : 'border-bone bg-white hover:border-slate/40'} ${disabled ? 'opacity-60' : ''}`}
          >
            <input type="checkbox" className="mt-1" checked={on} disabled={disabled} onChange={() => toggle(o.id)} />
            <span className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-carbon">{o.title}</span>
              <span className="text-[11.5px] leading-[1.45] text-slate">{o.desc}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
