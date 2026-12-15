import { Link } from 'react-router-dom';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import type { Block } from '@/api/services/storefrontTypes';
import type { ReactNode } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { BrandListBody } from '../../../brandList';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** Brand List: the layout, cell look, hover and marquee options are shared (brandList.tsx); this file only supplies the theme's own defaults. */
export function LogoListSection({ section, blocks, colors }: SharedSectionProps) {
  const { resolveLink } = useStorefront();
  if (!blocks.some(b => b.settings?.imageUrl)) return null;
  const wrap = (b: Block, img: ReactNode): ReactNode => {
    const link = b.settings.link;
    if (!link) return img;
    const target = resolveLink(link);
    return target.to ? <Link to={target.to} {...newTabProps(target)}>{img}</Link> : <a href={target.href} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{img}</a>;
  };
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align="center">
      <BrandListBody settings={section.settings} blocks={blocks} wrap={wrap}
        base={{ layout: 'row', frameClassName: 'sx-card rounded-[var(--lb-card-r)] px-8 py-10 md:px-14', frameStyle: { gap: '32px 64px', background: '#fff' }, radius: 'var(--lb-card-r)', line: '#e5e7eb' }} />
    </SectionShell>
  );
}
