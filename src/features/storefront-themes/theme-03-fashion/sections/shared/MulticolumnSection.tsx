import { useState } from 'react';
import { ImageLink } from '../../../HeroSlideLink';
import type { Block } from '@/api/services/storefrontTypes';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { RichContent } from '@/utils/richText';
import { PreviewBlock } from '../../../previewInspector';
import { imageFit } from '../../../imageFit';
import { fashionTheme as t, type FashionColors } from '../../theme.config';
import { LinkButton, SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** Maison: editorial columns. A tall image, then a display heading and the text under a thin rule. No card. */
function Column({ block, colors, ratio, center }: { block: Block; colors: FashionColors; ratio: unknown; center: boolean }) {
  const s = block.settings;
  const [errored, setErrored] = useState(false);
  const fit = imageFit(ratio, '4 / 5');
  return (
    <div className={`flex h-full min-w-0 flex-col gap-5 overflow-hidden [overflow-wrap:anywhere] ${center ? 'items-center text-center' : 'items-start'}`}>
      {s.imageUrl && !errored && (
        <div className="relative w-full overflow-hidden" style={{ ...fit.box, background: colors.bgAlt, borderRadius: t.imageRadiusPx }}>
          <img src={s.imageUrl} alt={s.heading ?? ''} loading="lazy" onError={() => setErrored(true)} style={fit.img} />
          <ImageLink settings={s} label={s.heading} />
        </div>
      )}
      <div className="flex min-w-0 max-w-full flex-col gap-3 pt-4" style={{ alignItems: center ? 'center' : 'flex-start', borderTop: `1px solid ${colors.ink}`, width: '100%' }}>
        {s.heading && <h3 className="m-0 text-[clamp(22px,2.4vw,30px)] leading-[1.15] tracking-[-0.015em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight, color: colors.ink }}>{s.heading}</h3>}
        {s.body && <RichContent text={s.body} headingColor={colors.ink} headingFont={t.fonts.display} className="text-[15px] leading-[1.75]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }} />}
        <div className="relative z-[2] mt-1"><LinkButton text={s.ctaText} link={s.ctaLink} variant="outline" /></div>
      </div>
    </div>
  );
}

export function MulticolumnSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(blocks.length, 3));
  const center = section.settings.textAlign === 'center';
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid gap-x-8 gap-y-12" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))` }}>
        {blocks.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <Column block={b} colors={colors} ratio={section.settings.imageRatio} center={center} />
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
