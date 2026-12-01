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

/** Tech: compact bordered rows, a small avatar beside name and role (like a staff directory). */
function Member({ name, role, bio, imageUrl, colors }: { name: string; role: string; bio?: string; imageUrl?: string; colors: BaseColors; center: boolean }) {
  const [errored, setErrored] = useState(false);
  const r = t.imageRadiusPx === '9999px' ? '9999px' : t.imageRadiusPx;
  return (
    <div className="flex h-full items-start gap-4 p-5" style={{ background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: t.productCardRadiusPx }}>
      {imageUrl && !errored ? (
        <img src={imageUrl} alt={name} loading="lazy" onError={() => setErrored(true)} className="size-16 shrink-0 object-cover" style={{ borderRadius: r }} />
      ) : (
        <span aria-hidden className="grid size-16 shrink-0 place-items-center text-lg font-semibold" style={{ background: colors.accent, color: colors.accentInk, fontFamily: t.fonts.display, borderRadius: r }}>{initials(name)}</span>
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="m-0 text-[16px] font-semibold leading-[1.3]" style={{ fontFamily: t.fonts.display, color: colors.ink }}>{name}</h3>
        {role && <p className="m-0 text-[12px] font-medium uppercase tracking-[0.08em]" style={{ fontFamily: t.fonts.body, color: colors.accent }}>{role}</p>}
        {bio && <p className="m-0 mt-2 text-[14px] leading-[1.6]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{bio}</p>}
      </div>
    </div>
  );
}

/** "Team grid": photo (or initials), name, role and a short bio per person. */
export function TeamGridSection({ section, blocks, colors }: SharedSectionProps) {
  const people = blocks.filter(b => b.settings.name);
  if (people.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(Math.max(people.length, 2), 3));
  const center = false;
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))` }}>
        {people.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <Member name={b.settings.name} role={b.settings.role ?? ''} bio={b.settings.bio} imageUrl={b.settings.imageUrl} colors={colors} center={center} />
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
