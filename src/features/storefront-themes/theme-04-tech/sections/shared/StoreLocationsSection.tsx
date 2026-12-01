import { ArrowUpRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PreviewBlock } from '../../../previewInspector';
import { copyText } from '../../../sectionCopy';
import { baseTheme as t } from '../../theme.base';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** Tech: joined bordered cells, an icon tile for each detail, a mono-style caption for the shop name. */
export function StoreLocationsSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const row = 'flex items-start gap-3 text-[14px] leading-relaxed no-underline';
  return (
    <SectionShell colors={colors} heading={section.settings.heading}>
      <div className="grid overflow-hidden" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', border: `1px solid ${colors.border}`, borderRadius: t.productCardRadiusPx, gap: 1, background: colors.border }}>
        {blocks.map((b, i) => {
          const s = b.settings;
          return (
            <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
              <article className="flex h-full flex-col gap-3 p-6" style={{ background: colors.bg, fontFamily: t.fonts.body, borderTop: `2px solid ${colors.accent}` }}>
                <h3 className="m-0 mb-1 text-[13px] font-semibold uppercase tracking-[0.1em]" style={{ fontFamily: t.fonts.display, color: colors.ink }}>{s.name}</h3>
                {s.address && <p className={`${row} m-0 whitespace-pre-line`} style={{ color: colors.inkMuted }}><MapPin size={17} className="mt-0.5 shrink-0" aria-hidden />{s.address}</p>}
                {s.phone && <a href={`tel:${String(s.phone).replace(/[^\d+]/g, '')}`} className={row} style={{ color: colors.ink }}><Phone size={17} className="mt-0.5 shrink-0" aria-hidden />{s.phone}</a>}
                {s.email && <a href={`mailto:${s.email}`} className={row} style={{ color: colors.ink }}><Mail size={17} className="mt-0.5 shrink-0" aria-hidden />{s.email}</a>}
                {s.hours && <p className={`${row} m-0 whitespace-pre-line`} style={{ color: colors.inkMuted }}><Clock size={17} className="mt-0.5 shrink-0" aria-hidden />{s.hours}</p>}
                {s.mapUrl && (
                  <a href={s.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-2 self-start pt-2 text-[13px] font-semibold no-underline" style={{ color: colors.accent }}>
                    {copyText(s, 'directionsLabel', 'Get directions')}
                    <ArrowUpRight size={14} aria-hidden />
                  </a>
                )}
              </article>
            </PreviewBlock>
          );
        })}
      </div>
    </SectionShell>
  );
}
