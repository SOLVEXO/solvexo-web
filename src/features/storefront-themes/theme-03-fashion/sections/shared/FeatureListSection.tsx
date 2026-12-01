import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../../previewInspector';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { featureIcon } from '../../../featureIcons';
import { fashionTheme as t } from '../../theme.config';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** "Feature list", Maison style: an editorial numbered list. No cards, just a hairline, a small numeral, a quiet line icon and generous type. */
export function FeatureListSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(Math.max(blocks.length, 2), 3));
  const center = section.settings.textAlign === 'center';
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid gap-x-10 gap-y-12" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(900 / cols)}px), 1fr))` }}>
        {blocks.map((b, i) => {
          const Icon = featureIcon(b.settings.icon);
          return (
            <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
              <div className={`flex h-full flex-col gap-5 pt-6 ${center ? 'items-center text-center' : 'items-start'}`} style={{ borderTop: `1px solid ${colors.ink}` }}>
                <div className={`flex w-full items-center gap-3 ${center ? 'justify-center' : 'justify-between'}`}>
                  <span dir="ltr" className="text-[12px] font-medium tracking-[0.22em]" style={{ fontFamily: t.fonts.body, color: colors.accent }}>{String(i + 1).padStart(2, '0')}</span>
                  <Icon size={20} strokeWidth={1.25} aria-hidden style={{ color: colors.ink }} />
                </div>
                <div className="flex flex-col gap-3">
                  {b.settings.title && <h3 className="m-0 text-[clamp(22px,2.4vw,30px)] leading-[1.15] tracking-[-0.015em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight, color: colors.ink }}>{b.settings.title}</h3>}
                  {b.settings.description && <p className="m-0 max-w-[34ch] text-[15px] leading-[1.75]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{renderRichText(b.settings.description)}</p>}
                </div>
              </div>
            </PreviewBlock>
          );
        })}
      </div>
    </SectionShell>
  );
}
