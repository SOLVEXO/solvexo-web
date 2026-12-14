import { useId, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { Clock, Globe, Info, Mail, MapPin, Phone } from 'lucide-react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { PreviewBlock } from '../../previewInspector';
import { useInlineEditActive } from '../../inlineEdit';
import { readFooterOptions, visibleFooterBlocks } from '../../navigation/headerOptions';
import { hasSocialTarget, socialHref } from '../../navigation/socialLinks';
import { SocialIcon } from '../../navigation/FooterParts';
import {
  INSTAGRAM_GRADIENT, brandColor, cardBoxStyle, formLookCss, hasFormLook, hexOf, infoItemHref, numOf, readableOn, resolveSocialLook,
  splitLayout, type ContactCardColors, type Settings,
} from './contactCard';

/**
 * Contact info card + the form beside it, shared by every theme. A theme only hands over its own section shell and its own
 * form renderer, so the card follows the theme's colours and fonts while the seller controls every detail of its look.
 */
type ShellProps = { colors: any; heading?: string; align?: 'left' | 'center'; children: ReactNode; padY?: boolean }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type SectionShellComponent = ComponentType<ShellProps>;

const ICONS = { address: MapPin, phone: Phone, email: Mail, hours: Clock, website: Globe, custom: Info } as const;

/** The footer's social links, as the footer itself would show them (only links that lead somewhere). */
function useFooterSocials(): { socials: Block[]; look: ReturnType<typeof readFooterOptions> } {
  const { theme } = useStorefront();
  const look = readFooterOptions(theme?.footer, '');
  const socials = visibleFooterBlocks(theme?.footer).filter(b => b.type === 'social_link' && hasSocialTarget(b));
  return { socials, look };
}

function SocialButtons({ socials, settings, fg }: { socials: Block[]; settings: Settings; fg: string }) {
  const { look: footer } = useFooterSocials();
  const look = resolveSocialLook(settings, footer);
  const radius = look.shape === 'circle' ? 9999 : Math.round(look.size * 0.3);
  const glyph = Math.max(12, Math.round(look.size * 0.45));
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {socials.map((b, i) => {
        const platform = String((b.settings as Settings).platform ?? '');
        const tone = look.color === 'custom' ? look.customColor : look.color === 'brand' ? brandColor(platform, fg) : null;
        const solid = !!tone && look.filled && look.shape !== 'plain';
        const brandBlack = look.color === 'brand' && tone === fg;
        const box: CSSProperties = look.shape === 'plain'
          ? { color: tone ?? fg, width: look.size, height: look.size }
          : solid
            ? {
              color: brandBlack ? '#fff' : readableOn(tone), width: look.size, height: look.size, borderRadius: radius,
              background: brandBlack ? '#000' : look.color === 'brand' && platform === 'instagram' ? INSTAGRAM_GRADIENT : (tone as string),
              ...(brandBlack ? { boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${fg} 35%, transparent)` } : {}),
            }
            : { color: tone ?? fg, width: look.size, height: look.size, borderRadius: radius, background: `color-mix(in srgb, ${tone ?? fg} ${tone ? 16 : 10}%, transparent)` };
        return (
          <a key={b._id ?? i} href={socialHref(b.settings as Settings) ?? undefined} target="_blank" rel="noopener noreferrer" aria-label={platform}
            className="grid place-items-center transition-opacity hover:opacity-70" style={box}>
            <SocialIcon platform={platform} size={glyph} />
          </a>
        );
      })}
    </div>
  );
}

/** The card: heading, a line of text, the lines (address, phone, email, hours...) and the social icons. */
export function ContactInfoCard({ settings, blocks, colors, displayFont }: { settings: Settings; blocks: Block[]; colors: ContactCardColors; displayFont?: string }) {
  const editing = useInlineEditActive();
  const { socials } = useFooterSocials();
  const box = cardBoxStyle(settings, colors);
  const ink = (box.color as string) || colors.ink;
  const muted = `color-mix(in srgb, ${ink} 72%, transparent)`;
  const iconColor = hexOf(settings.iconColor) ?? ink;
  const heading = typeof settings.cardHeading === 'string' ? settings.cardHeading.trim() : '';
  const text = typeof settings.cardText === 'string' ? settings.cardText.trim() : '';
  const items = blocks.filter(b => b.type === 'info_item');
  const showIcons = settings.showIcons !== false;
  const showSocial = settings.showSocial !== false;
  const headingSize = numOf(settings.cardHeadingSize, 14, 60) ?? 30;
  return (
    <div className="flex flex-col gap-5" style={{ ...box, boxSizing: 'border-box', height: '100%' }}>
      {heading && <h2 className="m-0" style={{ fontSize: headingSize, lineHeight: 1.15, color: ink, unicodeBidi: 'plaintext', ...(displayFont ? { fontFamily: displayFont } : {}) }}>{heading}</h2>}
      {text && <p className="m-0 whitespace-pre-line text-[15px] leading-relaxed" style={{ color: muted, unicodeBidi: 'plaintext' }}>{text}</p>}
      {items.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {items.map((b, i) => {
            const s = b.settings as Settings;
            const kind = typeof s.kind === 'string' && s.kind in ICONS ? (s.kind as keyof typeof ICONS) : 'custom';
            const Icon = ICONS[kind];
            const value = String(s.value ?? '');
            const label = typeof s.label === 'string' ? s.label.trim() : '';
            const href = infoItemHref(kind, value);
            const body = (
              <span className="min-w-0">
                {label && <span className="block text-[12px] font-semibold uppercase tracking-wide" style={{ color: muted }}>{label}</span>}
                <span className="block whitespace-pre-line text-[15px] leading-snug" style={{ color: ink, unicodeBidi: 'plaintext', overflowWrap: 'anywhere' }}>{value}</span>
              </span>
            );
            return (
              <li key={b._id ?? i}>
                <PreviewBlock blockId={String(b._id ?? i)}>
                  <div className="flex items-start gap-3">
                    {showIcons && <Icon size={19} className="mt-0.5 shrink-0" style={{ color: iconColor }} aria-hidden />}
                    {href
                      ? <a href={href} {...(kind === 'website' ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="min-w-0 no-underline hover:underline" style={{ color: ink }}>{body}</a>
                      : body}
                  </div>
                </PreviewBlock>
              </li>
            );
          })}
        </ul>
      )}
      {showSocial && socials.length > 0 && <SocialButtons socials={socials} settings={settings} fg={ink} />}
      {editing && showSocial && socials.length === 0 && (
        <p className="m-0 rounded text-[13px]" style={{ color: muted, border: `1px dashed ${muted}`, padding: 8 }}>
          Social icons appear here once you add social links in Header &amp; Footer.
        </p>
      )}
      {editing && !heading && !text && items.length === 0 && (
        <p className="m-0 text-[14px]" style={{ color: muted }}>Add a heading, some text or lines (address, phone, email) to this card.</p>
      )}
    </div>
  );
}

/** The card on its own, on any page. */
export function ContactInfoSection({ section, blocks, colors, Shell, displayFont }: {
  section: Section; blocks: Block[]; colors: ContactCardColors; Shell: SectionShellComponent; displayFont?: string;
}) {
  const s = section.settings as Settings;
  return (
    <Shell colors={colors} heading={typeof s.heading === 'string' ? s.heading : undefined} align="center">
      <ContactInfoCard settings={s} blocks={blocks} colors={colors} displayFont={displayFont} />
    </Shell>
  );
}

/**
 * The form section. Without an info card it is the theme's own form. With `showInfo` the card and the form sit side by side
 * (stacked on phones). The seller's form look (field borders, button colour...) is applied here for every theme.
 * `renderForm(bare)` draws the theme's form; `bare` = without its own shell/heading so it fits a column.
 */
export function ContactFormLayout({ section, blocks, colors, Shell, renderForm, displayFont }: {
  section: Section; blocks: Block[]; colors: ContactCardColors; Shell: SectionShellComponent;
  renderForm: (bare: boolean) => ReactNode; displayFont?: string;
}) {
  const s = section.settings as Settings;
  const scope = `cfx${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const css = hasFormLook(s) ? formLookCss(scope, s) : '';
  const split = s.showInfo === true && s.display !== 'popup';
  const style = css ? <style>{css}</style> : null;
  if (!split) {
    return <div className={css ? scope : undefined}>{style}{renderForm(false)}</div>;
  }
  const { infoLeft, infoPercent, gap } = splitLayout(s);
  const card = <ContactInfoCard settings={s} blocks={blocks} colors={colors} displayFont={displayFont} />;
  const form = (
    <div className={scope} style={{ minWidth: 0 }}>
      {style}
      {typeof s.intro === 'string' && s.intro.trim() && <p className="m-0 mb-5 text-base leading-relaxed" style={{ color: colors.inkMuted }}>{s.intro}</p>}
      {renderForm(true)}
    </div>
  );
  const cols = infoLeft ? `${infoPercent}fr ${100 - infoPercent}fr` : `${100 - infoPercent}fr ${infoPercent}fr`;
  return (
    <Shell colors={colors} heading={typeof s.heading === 'string' ? s.heading : undefined} align="center">
      <style>{`.cfx-row{display:grid;grid-template-columns:var(--cfx-cols);gap:var(--cfx-gap);align-items:stretch}@media (max-width:767px){.cfx-row{grid-template-columns:1fr!important}}`}</style>
      <div className="cfx-row" style={{ ['--cfx-cols' as string]: cols, ['--cfx-gap' as string]: `${gap}px` }}>
        {infoLeft ? <>{card}{form}</> : <>{form}{card}</>}
      </div>
    </Shell>
  );
}
