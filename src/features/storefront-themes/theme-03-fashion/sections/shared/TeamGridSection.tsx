import { useState } from 'react';
import { PreviewBlock } from '../../../previewInspector';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { fashionTheme as t, type FashionColors } from '../../theme.config';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Maison: tall editorial portraits, no card. Name in the display face, role as a tracked accent caption. */
function Member({ name, role, bio, imageUrl, colors, center }: { name: string; role: string; bio?: string; imageUrl?: string; colors: FashionColors; center: boolean }) {
  const [errored, setErrored] = useState(false);
  return (
    <div className={`flex h-full flex-col gap-4 ${center ? 'items-center text-center' : 'items-start'}`}>
      {imageUrl && !errored ? (
        <img src={imageUrl} alt={name} loading="lazy" onError={() => setErrored(true)} className="w-full object-cover" style={{ aspectRatio: '3 / 4', borderRadius: t.imageRadiusPx }} />
      ) : (
        <span aria-hidden className="grid w-full place-items-center text-[clamp(48px,7vw,88px)] font-light" style={{ aspectRatio: '3 / 4', background: colors.bgAlt, color: colors.accent, fontFamily: t.fonts.display, borderRadius: t.imageRadiusPx }}>{initials(name)}</span>
      )}
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 text-[22px] leading-[1.15] tracking-[-0.01em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight, color: colors.ink }}>{name}</h3>
        {role && <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ fontFamily: t.fonts.body, color: colors.accent }}>{role}</p>}
        {bio && <p className="m-0 mt-2 max-w-[36ch] text-[15px] leading-[1.7]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{bio}</p>}
      </div>
    </div>
  );
}

/** "Team grid": photo (or initials), name, role and a short bio per person. */
export function TeamGridSection({ section, blocks, colors }: SharedSectionProps) {
  const people = blocks.filter(b => b.settings.name);
  if (people.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(Math.max(people.length, 2), 4));
  const center = section.settings.textAlign === 'center';
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid gap-x-6 gap-y-12" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))` }}>
        {people.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <Member name={b.settings.name} role={b.settings.role ?? ''} bio={b.settings.bio} imageUrl={b.settings.imageUrl} colors={colors} center={center} />
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
