import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../../previewInspector';
import { columnCount } from '@/features/storefront/browse/gridLayout';
import { featureIcon } from '../../../featureIcons';
import { baseTheme as t } from '../../theme.base';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

/** "Feature list", Tech style: a joined spec grid. Hairline-bordered cells, a square icon tile and tight, precise type. */
export function FeatureListSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const cols = columnCount(section.settings.columns, Math.min(Math.max(blocks.length, 2), 4));
  const center = section.settings.textAlign === 'center';
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="grid overflow-hidden" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${Math.floor(960 / cols)}px), 1fr))`, border: `1px solid ${colors.border}`, borderRadius: t.productCardRadiusPx, gap: 1, background: colors.border }}>
        {blocks.map((b, i) => {
          const Icon = featureIcon(b.settings.icon);
          return (
            <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
              <div className={`sx-card flex h-full flex-col gap-4 p-6 ${center ? 'items-center text-center' : 'items-start'}`} style={{ background: colors.bg }}>
                <span className="grid size-11 place-items-center" style={{ background: colors.accent, color: colors.accentInk, borderRadius: t.productCardRadiusPx === '9999px' ? '12px' : t.productCardRadiusPx }}><Icon size={20} aria-hidden /></span>
                <div className="flex flex-col gap-1.5">
                  {b.settings.title && <h3 className="m-0 text-[16px] font-semibold leading-[1.3] tracking-[-0.01em]" style={{ fontFamily: t.fonts.display, color: colors.ink }}>{b.settings.title}</h3>}
                  {b.settings.description && <p className="m-0 text-[14px] leading-[1.6]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{renderRichText(b.settings.description)}</p>}
                </div>
              </div>
            </PreviewBlock>
          );
        })}
      </div>
    </SectionShell>
  );
}
