import { Leaf, Shield, Heart, Star, Check, Sparkles, Award, Droplet, type LucideIcon } from 'lucide-react';
import { freshcartTheme as t } from '../theme.config';
import { SectionShell } from './SectionShell';
import type { SharedSectionProps } from './shared/types';

const ICON_MAP: Record<string, LucideIcon> = {
  leaf: Leaf, shield: Shield, heart: Heart, star: Star,
  check: Check, sparkles: Sparkles, award: Award, droplet: Droplet,
};

export function FreshcartFeatureListSection({ section, blocks, colors }: SharedSectionProps) {
  if (blocks.length === 0) return null;
  const center = section.settings.textAlign === 'center';
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align={center ? 'center' : 'left'}>
      <div className="mx-auto grid gap-6" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(200px, 1fr))`, maxWidth: '1200px' }}>
        {blocks.map((b, i) => {
          const s = b.settings as Record<string, any>;
          const Icon = ICON_MAP[s.icon] ?? Star;
          return (
            <div key={b._id ?? i} className="flex flex-col gap-2.5" style={{ alignItems: center ? 'center' : 'flex-start', textAlign: center ? 'center' : 'left' }}>
              <span className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center" style={{ background: `${colors.accent}15`, color: colors.accent }}>
                <Icon size={19} />
              </span>
              <p className="m-0 text-[15px] font-medium" style={{ color: colors.ink, fontFamily: t.fonts.body }}>{s.title}</p>
              {s.description && <p className="m-0 text-[13px] leading-relaxed opacity-70" style={{ color: colors.inkMuted, fontFamily: t.fonts.body }}>{s.description}</p>}
            </div>
          );
        })}
      </div>
    </SectionShell>
  );
}