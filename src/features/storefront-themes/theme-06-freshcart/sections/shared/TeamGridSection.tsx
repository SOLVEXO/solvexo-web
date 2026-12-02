import { useState } from 'react';
import { PreviewBlock } from '../../../previewInspector';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { baseTheme as t, type BaseColors } from '../../theme.base';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Freshcart: soft white cards with a big round portrait, centred, light type. */
function Member({ name, role, bio, imageUrl, colors }: { name: string; role: string; bio?: string; imageUrl?: string; colors: BaseColors; center: boolean }) {
  const [errored, setErrored] = useState(false);
  return (
    <div className="sx-card flex h-full flex-col items-center gap-4 px-6 py-8 text-center" style={{ background: '#fff', borderRadius: t.productCardRadiusPx }}>
      {imageUrl && !errored ? (
        <img src={imageUrl} alt={name} loading="lazy" onError={() => setErrored(true)} className="size-28 object-cover" style={{ borderRadius: '9999px' }} />
      ) : (
        <span aria-hidden className="grid size-28 place-items-center rounded-full text-3xl font-light" style={{ background: `color-mix(in srgb, ${colors.accent} 14%, transparent)`, color: colors.accent, fontFamily: t.fonts.display }}>{initials(name)}</span>
      )}
      <div className="flex flex-col gap-1">
        <h3 className="m-0 text-[19px] font-medium" style={{ fontFamily: t.fonts.display, color: colors.ink }}>{name}</h3>
        {role && <p className="m-0 text-[14px] font-light" style={{ fontFamily: t.fonts.body, color: colors.accent }}>{role}</p>}
        {bio && <p className="m-0 mt-2 text-[15px] font-light leading-[1.65]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{bio}</p>}
      </div>
    </div>
  );
}

/** "Team grid": photo (or initials), name, role and a short bio per person. */
export function TeamGridSection({ section, blocks, colors }: SharedSectionProps) {
  const people = blocks.filter(b => b.settings.name);
  if (people.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(Math.max(people.length, 2), 4));
  const center = true;
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))` }}>
        {people.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <Member name={b.settings.name} role={b.settings.role ?? ''} bio={b.settings.bio} imageUrl={b.settings.imageUrl} colors={colors} center={center} />
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
