import { useId, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { Clock, Globe, Info, Mail, MapPin, Phone } from 'lucide-react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { PreviewBlock } from '../../previewInspector';
import { useInlineEditActive } from '../../inlineEdit';
import { readFooterOptions, visibleFooterBlocks } from '../../navigation/headerOptions';
import { hasSocialTarget, socialHref } from '../../navigation/socialLinks';
import { SocialIcon } from '../../navigation/FooterParts';
import { SocialGlyph } from '@/features/storefront/chrome/SocialGlyph';
import { socialLabel } from '@/features/storefront/chrome/iconPath';
import {
  INSTAGRAM_GRADIENT, brandColor, cardBoxStyle, eyebrowStyle, formLookCss, hasFormLook, headingStyle, hexOf, iconLook, infoItemHref, numOf,
  readableOn, resolveSocialLook, splitLayout, type ContactCardColors, type Settings,
} from './contactCard';
import { Eyebrow } from '../../Eyebrow';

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
          <a key={b._id ?? i} href={socialHref(b.settings as Settings) ?? undefined} target="_blank" rel="noopener noreferrer" aria-label={socialLabel(b.settings as Settings)}
            className="grid place-items-center transition-opacity hover:opacity-70" style={box}>
            <SocialGlyph settings={b.settings as Settings} size={glyph}><SocialIcon platform={platform} size={glyph} /></SocialGlyph>
          </a>
        );
      })}
    </div>
  );
}

/** The card: heading, a line of text, the lines (address, phone, email, hours...) and the social icons. */
export function ContactInfoCard({ settings, blocks, colors, displayFont }: { settings: Settings; blocks: Block[]; colors: ContactCardColors; displayFont?: string }) {
  const editing = useInlineEditActive();
  const { socials: footerSocials } = useFooterSocials();
  // The card's own social links win. Only a card that has none keeps showing the footer's (so older stores look the same).
  const ownSocialBlocks = blocks.filter(b => b.type === 'social_link');
  const socials = ownSocialBlocks.length > 0 ? ownSocialBlocks.filter(b => hasSocialTarget(b)) : footerSocials;
  const box = cardBoxStyle(settings, colors);
  const ink = (box.color as string) || colors.ink;
  const muted = `color-mix(in srgb, ${ink} 72%, transparent)`;
  const iconColor = hexOf(settings.iconColor) ?? ink;
  const heading = typeof settings.cardHeading === 'string' ? settings.cardHeading.trim() : '';
  const text = typeof settings.cardText === 'string' ? settings.cardText.trim() : '';
  const eyebrow = typeof settings.cardEyebrow === 'string' ? settings.cardEyebrow.trim() : '';
  const items = blocks.filter(b => b.type === 'info_item');
  const showIcons = settings.showIcons !== false;
  const showSocial = settings.showSocial !== false;
  const headingSize = numOf(settings.cardHeadingSize, 8, 200);
  const icon = iconLook(settings, iconColor);
  const valueSize = numOf(settings.itemValueSize, 8, 80) ?? 15;
  const labelSize = numOf(settings.itemLabelSize, 8, 60) ?? 12;
  const textSize = numOf(settings.cardTextSize, 8, 80) ?? 15;
  const itemGap = numOf(settings.itemGap, 0, 120) ?? 14;
  const dividers = settings.showDividers === true;
  const dividerLine = `${numOf(settings.dividerWidth, 1, 20) ?? 1}px solid ${hexOf(settings.dividerColor) ?? `color-mix(in srgb, ${ink} 14%, transparent)`}`;
  return (
    <div className="flex flex-col gap-5" style={{ ...box, boxSizing: 'border-box', height: '100%' }}>
      {eyebrow && <Eyebrow className="m-0 -mb-3" style={eyebrowStyle(settings, iconColor)}>{eyebrow}</Eyebrow>}
      {heading && <h2 className="m-0" style={headingStyle(settings, ink, headingSize, displayFont)}>{heading}</h2>}
      {text && <p className="m-0 whitespace-pre-line leading-relaxed" style={{ color: muted, fontSize: textSize, unicodeBidi: 'plaintext' }}>{text}</p>}
      {items.length > 0 && (
        <ul className="m-0 flex list-none flex-col p-0" style={{ gap: dividers ? 0 : itemGap }}>
          {items.map((b, i) => {
            const s = b.settings as Settings;
            const kind = typeof s.kind === 'string' && s.kind in ICONS ? (s.kind as keyof typeof ICONS) : 'custom';
            const Icon = ICONS[kind];
            const value = String(s.value ?? '');
            const label = typeof s.label === 'string' ? s.label.trim() : '';
            const href = infoItemHref(kind, value);
            const body = (
              <span className="min-w-0">
                {label && <span className="block font-semibold uppercase tracking-wide" style={{ color: muted, fontSize: labelSize }}>{label}</span>}
                <span className="block whitespace-pre-line leading-snug" style={{ color: ink, fontSize: valueSize, unicodeBidi: 'plaintext', overflowWrap: 'anywhere' }}>{value}</span>
              </span>
            );
            return (
              <li key={b._id ?? i} style={dividers ? { padding: `${Math.round(itemGap / 2)}px 0`, borderBottom: i < items.length - 1 ? dividerLine : undefined } : undefined}>
                <PreviewBlock blockId={String(b._id ?? i)}>
                  <div className="flex items-start gap-3">
                    {showIcons && (icon.style === 'plain'
                      ? <Icon size={icon.glyph} className="mt-0.5 shrink-0" style={{ color: icon.color }} aria-hidden />
                      : <span className="grid shrink-0 place-items-center" style={icon.boxStyle} aria-hidden><Icon size={icon.glyph} style={{ color: icon.color }} /></span>)}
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
          {ownSocialBlocks.length > 0
            ? 'Add a link to each social icon: icons without a link are not shown.'
            : 'Add social links to this card (Add block → Social link). Until then it shows the social links from your footer.'}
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
  const { infoLeft, infoPercent, gap, align } = splitLayout(s);
  const card = <ContactInfoCard settings={s} blocks={blocks} colors={colors} displayFont={displayFont} />;
  const form = (
    <div className={scope} style={{ minWidth: 0 }}>
      {style}
      {typeof s.formEyebrow === 'string' && s.formEyebrow.trim() && <Eyebrow className="m-0 mb-2" style={eyebrowStyle(s, colors.ink)}>{s.formEyebrow}</Eyebrow>}
      {typeof s.formHeading === 'string' && s.formHeading.trim() && <h2 className="m-0 mb-4" style={headingStyle(s, colors.ink, numOf(s.formHeadingSize, 8, 200) ?? numOf(s.cardHeadingSize, 8, 200), displayFont)}>{s.formHeading}</h2>}
      {typeof s.intro === 'string' && s.intro.trim() && <p className="m-0 mb-5 text-base leading-relaxed" style={{ color: colors.inkMuted }}>{s.intro}</p>}
      {renderForm(true)}
    </div>
  );
  const cols = infoLeft ? `${infoPercent}fr ${100 - infoPercent}fr` : `${100 - infoPercent}fr ${infoPercent}fr`;
  return (
    <Shell colors={colors} heading={typeof s.heading === 'string' ? s.heading : undefined} align="center">
      <style>{`.cfx-row{display:grid;grid-template-columns:var(--cfx-cols);gap:var(--cfx-gap);align-items:var(--cfx-align)}@media (max-width:767px){.cfx-row{grid-template-columns:1fr!important}}`}</style>
      <div className="cfx-row" style={{ ['--cfx-cols' as string]: cols, ['--cfx-gap' as string]: `${gap}px`, ['--cfx-align' as string]: align === 'start' ? 'start' : align === 'end' ? 'end' : align }}>
        {infoLeft ? <>{card}{form}</> : <>{form}{card}</>}
      </div>
    </Shell>
  );
}
