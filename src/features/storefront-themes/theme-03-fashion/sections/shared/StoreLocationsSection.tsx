import { ArrowUpRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PreviewBlock } from '../../../previewInspector';
import { copyText } from '../../../sectionCopy';
import { fashionTheme as t } from '../../theme.config';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** Maison: an editorial list. The shop name on the left, its details on the right, hairline between locations. */
export function StoreLocationsSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const row = 'flex items-start gap-3 text-[15px] leading-relaxed no-underline';
  return (
    <SectionShell colors={colors} heading={section.settings.heading}>
      <div className="flex flex-col" style={{ borderTop: `1px solid ${colors.ink}` }}>
        {blocks.map((b, i) => {
          const s = b.settings;
          return (
            <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
              <article className="grid gap-4 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-12" style={{ borderBottom: `1px solid ${colors.border}`, fontFamily: t.fonts.body }}>
                <h3 className="m-0 text-[clamp(24px,3vw,36px)] leading-[1.1] tracking-[-0.015em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight, color: colors.ink }}>{s.name}</h3>
                <div className="flex flex-col gap-3">
                {s.address && <p className={`${row} m-0 whitespace-pre-line`} style={{ color: colors.inkMuted }}><MapPin size={17} className="mt-0.5 shrink-0" aria-hidden />{s.address}</p>}
                {s.phone && <a href={`tel:${String(s.phone).replace(/[^\d+]/g, '')}`} className={row} style={{ color: colors.ink }}><Phone size={17} className="mt-0.5 shrink-0" aria-hidden />{s.phone}</a>}
                {s.email && <a href={`mailto:${s.email}`} className={row} style={{ color: colors.ink }}><Mail size={17} className="mt-0.5 shrink-0" aria-hidden />{s.email}</a>}
                {s.hours && <p className={`${row} m-0 whitespace-pre-line`} style={{ color: colors.inkMuted }}><Clock size={17} className="mt-0.5 shrink-0" aria-hidden />{s.hours}</p>}
                {s.mapUrl && (
                  <a href={s.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 self-start pt-1 text-sm font-semibold no-underline" style={{ color: colors.ink, borderBottom: `1px solid ${colors.ink}` }}>
                    {copyText(s, 'directionsLabel', 'Get directions')}
                    <ArrowUpRight size={14} className="fx-flip-rtl" aria-hidden />
                  </a>
                )}
                </div>
              </article>
            </PreviewBlock>
          );
        })}
      </div>
    </SectionShell>
  );
}
