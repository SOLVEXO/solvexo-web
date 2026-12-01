import { useState } from 'react';
import { ImageLink } from '../../../HeroSlideLink';
import type { Block } from '@/api/services/storefrontTypes';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { RichContent } from '@/utils/richText';
import { PreviewBlock } from '../../../previewInspector';
import { imageFit } from '../../../imageFit';
import { baseTheme as t, type BaseColors } from '../../theme.base';
import { LinkButton, SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** Tech: a bordered card, the image flush to the top edge, content below in compact type. */
function Column({ block, colors, ratio, center }: { block: Block; colors: BaseColors; ratio: unknown; center: boolean }) {
  const s = block.settings;
  const [errored, setErrored] = useState(false);
  const fit = imageFit(ratio, '16 / 10');
  return (
    <div className={`flex h-full min-w-0 flex-col overflow-hidden [overflow-wrap:anywhere] ${center ? 'items-center text-center' : 'items-start'}`} style={{ background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: t.productCardRadiusPx }}>
      {s.imageUrl && !errored && (
        <div className="relative w-full overflow-hidden" style={{ ...fit.box, background: colors.bgAlt }}>
          <img src={s.imageUrl} alt={s.heading ?? ''} loading="lazy" onError={() => setErrored(true)} style={fit.img} />
          <ImageLink settings={s} label={s.heading} />
        </div>
      )}
      <div className="flex min-w-0 max-w-full flex-1 flex-col gap-2 p-5" style={{ alignItems: center ? 'center' : 'flex-start' }}>
        {s.heading && <h3 className="m-0 text-[17px] font-semibold leading-[1.3] tracking-[-0.01em]" style={{ fontFamily: t.fonts.display, color: colors.ink }}>{s.heading}</h3>}
        {s.body && <RichContent text={s.body} headingColor={colors.ink} headingFont={t.fonts.display} className="text-[14px] leading-[1.6]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }} />}
        <div className="relative z-[2] mt-auto pt-2"><LinkButton text={s.ctaText} link={s.ctaLink} variant="outline" /></div>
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
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))` }}>
        {blocks.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <Column block={b} colors={colors} ratio={section.settings.imageRatio} center={center} />
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
