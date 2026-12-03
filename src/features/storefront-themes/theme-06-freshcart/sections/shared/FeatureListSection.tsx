import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../../previewInspector';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { featureIcon } from '../../../featureIcons';
import { baseTheme as t } from '../../theme.base';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** "Feature list", Freshcart style: soft white cards, a round tinted icon bubble beside the text, light weight type. */
export function FeatureListSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(Math.max(blocks.length, 2), 3));
  const center = section.settings.textAlign === 'center';
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))` }}>
        {blocks.map((b, i) => {
          const Icon = featureIcon(b.settings.icon);
          return (
            <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
              <div className={`sx-card flex h-full items-center gap-5 p-6 ${center ? 'flex-col text-center' : ''}`} style={{ background: '#fff', borderRadius: t.productCardRadiusPx }}>
                <span className="grid size-14 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in srgb, ${colors.accent} 14%, transparent)`, color: colors.accent }}><Icon size={24} strokeWidth={1.5} aria-hidden /></span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  {b.settings.title && <h3 className="m-0 text-[19px] font-medium leading-[1.25]" style={{ fontFamily: t.fonts.display, color: colors.ink }}>{b.settings.title}</h3>}
                  {b.settings.description && <p className="m-0 text-[15px] font-light leading-[1.65]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{renderRichText(b.settings.description)}</p>}
                </div>
              </div>
            </PreviewBlock>
          );
        })}
      </div>
    </SectionShell>
  );
}
