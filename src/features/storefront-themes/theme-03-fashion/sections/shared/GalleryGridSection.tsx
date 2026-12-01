import { useState } from 'react';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { Link } from 'react-router-dom';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { PreviewBlock } from '../../../previewInspector';
import { imageFit } from '../../../imageFit';
import { fashionTheme as t, type FashionColors } from '../../theme.config';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

function Photo({ block, colors, ratio }: { block: Block; colors: FashionColors; ratio: unknown }) {
  const { resolveLink } = useStorefront();
  const [errored, setErrored] = useState(false);
  const s = block.settings;
  if (!s.imageUrl || errored) return null;
  const fit = imageFit(ratio, '1 / 1');
  const img = (
    <div className="sx-media group overflow-hidden" style={{ ...fit.box, background: colors.bgAlt, borderRadius: t.imageRadiusPx }}>
      <img src={s.imageUrl} alt={s.alt ?? ''} loading="lazy" onError={() => setErrored(true)} className="transition-transform duration-700 group-hover:scale-105" style={fit.img} />
    </div>
  );
  const target = s.link ? resolveLink(s.link) : null;
  const linked = !target ? img : target.to ? <Link to={target.to} {...newTabProps(target)} className="block">{img}</Link>
    : <a href={target.href} className="block" {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{img}</a>;
  const caption = typeof s.caption === 'string' ? s.caption.trim() : '';
  return caption ? <figure className="m-0">{linked}<figcaption className="mt-3 text-[11px] font-semibold uppercase leading-snug tracking-[0.18em]" style={{ color: colors.inkMuted, unicodeBidi: 'plaintext' }}>{caption}</figcaption></figure> : linked;
}

export function GalleryGridSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const cols = columnCount(section.settings.columns, 3);
  return (
    <SectionShell colors={colors} heading={section.settings.heading}>
      <div className="grid gap-4 md:gap-6" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${Math.floor(1100 / cols)}px), 1fr))` }}>
        {blocks.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <div style={{ gridColumn: i === 0 && blocks.length >= 3 ? 'span 2' : undefined }}><Photo block={b} colors={colors} ratio={section.settings.imageRatio} /></div>
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
