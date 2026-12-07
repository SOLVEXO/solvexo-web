import { PromoCardsGrid } from '@/features/storefront/sections/PromoCardsGrid';
import { freshcartTheme as t } from '../theme.config';
import { SectionShell } from './SectionShell';
import type { SharedSectionProps } from './shared/types';

export function FreshcartPromoCardsSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const cardRadius = t.cardRadiusPx;
  return (
    <SectionShell colors={colors} heading={section.settings.heading}>
      <PromoCardsGrid settings={section.settings} blocks={blocks} tokens={{
        fontDisplay: t.fonts.display, fontBody: t.fonts.body,
        buttonRadius: t.buttonRadiusPx, cardRadius,
        ink: colors.ink, inkMuted: colors.inkMuted, panelBg: '#fff',
        accent: colors.accent, accentInk: colors.accentInk,
      }} />
    </SectionShell>
  );
}