/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { LayoutGridSection } from '../../LayoutGridSection';
import { tokens } from './ExtraSections';
import { SpotlightProductSection } from '../../SpotlightSection';
import { HeroSplitSection } from '../../HeroSplitSection';
import { FreshcartBookingSection } from './FreshcartBookingSection';
import { DocumentsGridSection } from '@/features/storefront-themes/core/documents/DocumentsGrid';
import { useState } from 'react';
import { CardOverridesProvider } from '../../core/product/cardOverrides';
import { Plus } from 'lucide-react';
import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../previewInspector';
import { eyebrowText } from '../../sectionCopy';
import { useStoreFaqBlocks } from '../../useStoreFaqBlocks';
import { baseTheme as t } from '../theme.base';
import { registerFreshcartSection } from './freshcartSectionRegistry';
import { SectionShell } from './SectionShell';
import { FreshcartMulticolumnSection } from './FreshcartMulticolumnSection';
import { FreshcartImageBannerSection } from './FreshcartImageBannerSection';
import { FreshcartGalleryGridSection } from './FreshcartGalleryGridSection';
import { FreshcartFeatureListSection } from './FreshcartFeatureListSection';
import { FreshcartPromoCardsSection } from './FreshcartPromoCardsSection';
import { LogoListSection } from './shared/LogoListSection';
import { MarqueeSection } from './shared/MarqueeSection';
import { CustomHtmlSection } from './shared/CustomHtmlSection';
import { CollectionListSection } from './shared/CollectionListSection';
import { StoreLocationsSection } from './shared/StoreLocationsSection';
import { ContactFormSection } from './shared/ContactFormSection';
import { ContactFormLayout, ContactInfoSection } from '../../core/contact/ContactSections';
import { makeReviewSections } from '../../core/reviews/ReviewSections';
import { freshcartReviewSkin } from './reviewSkin';

const { ReviewFormSection, LiveReviewsSection } = makeReviewSections(freshcartReviewSkin);
import { RelatedProductsSection } from './shared/RelatedProductsSection';
import { CollectionColumnsSection } from './shared/CollectionColumnsSection';
import { ImageMosaicSection } from './shared/ImageMosaicSection';
import { TeamGridSection } from './shared/TeamGridSection';
import { StatsCounterSection } from './shared/StatsCounterSection';
import { ts } from '@/utils/tStatic';
import { VideoUnsupported } from '../../VideoEmbed';
import { VideoBody, resolveVideo } from '../../VideoSection';
import { MapBody } from '../../MapSection';
import { mapEmbedSrc } from '../../mapEmbed';

registerFreshcartSection('multicolumn', (section, blocks, colors) => <FreshcartMulticolumnSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('image_mosaic', (section, blocks, colors) => <ImageMosaicSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('collection_columns',(section, blocks, colors) => <CollectionColumnsSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('promo_cards',(section, blocks, colors) => <FreshcartPromoCardsSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('logo_list',(section, blocks, colors) => <LogoListSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('marquee', (section, blocks, colors) => <MarqueeSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('custom_html', (section, blocks, colors) => <CustomHtmlSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('image_banner', (section, blocks, colors) => <FreshcartImageBannerSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('collection_list', (section, blocks, colors) => <CollectionListSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('gallery_grid', (section, blocks, colors) => <FreshcartGalleryGridSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('spotlight_product', (section, blocks, colors) => <SpotlightProductSection section={section} blocks={blocks} colors={colors} theme={tokens()} />);
registerFreshcartSection('layout_grid', (section, blocks, colors) => <LayoutGridSection section={section} blocks={blocks} colors={colors} displayFont={t.fonts.display} />);
registerFreshcartSection('hero_split', (section, blocks, colors) => <HeroSplitSection section={section} blocks={blocks} colors={colors} displayFont={t.fonts.display} />);
registerFreshcartSection('store_locations', (section, blocks, colors) => <StoreLocationsSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('contact_form', (section, blocks, colors) => (
  <ContactFormLayout section={section} blocks={blocks} colors={colors} Shell={SectionShell} displayFont={t.fonts.display}
    renderForm={bare => <ContactFormSection section={bare ? { ...section, settings: { ...section.settings, __bare: true } } : section} blocks={blocks} colors={colors} />} />
));
registerFreshcartSection('contact_info', (section, blocks, colors) => <ContactInfoSection section={section} blocks={blocks} colors={colors} Shell={SectionShell} displayFont={t.fonts.display} />);
registerFreshcartSection('review_form', (section, _blocks, colors) => <ReviewFormSection section={section} colors={colors} Shell={SectionShell} displayFont={t.fonts.display} />);
registerFreshcartSection('customer_reviews', (section, _blocks, colors) => <LiveReviewsSection section={section} colors={colors} Shell={SectionShell} displayFont={t.fonts.display} />);
registerFreshcartSection('booking', (section, blocks, colors) => <FreshcartBookingSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('related_products', (section, blocks, colors) => <CardOverridesProvider settings={section.settings}><RelatedProductsSection section={section} blocks={blocks} colors={colors} /></CardOverridesProvider>);
registerFreshcartSection('feature_list', (section, blocks, colors) => <FreshcartFeatureListSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('team_grid', (section, blocks, colors) => <TeamGridSection section={section} blocks={blocks} colors={colors} />);
registerFreshcartSection('stats_counter', (section, blocks, colors) => <StatsCounterSection section={section} blocks={blocks} colors={colors} />);
// ── Divider ───────────────────────────────────────────────────────────────────
registerFreshcartSection('divider', (section, _b, colors) => {
  const h = Math.min(160, Math.max(0, Number(section.settings.height) || 32));
  return (
    <div style={{ padding: `0 ${t.layout.containerPadX}`, height: h, display: 'flex', alignItems: 'center' }}>
      {section.settings.style !== 'space' && <hr className="mx-auto w-full border-0 border-t" style={{ maxWidth: t.layout.maxWidth, borderColor: colors.border }} />}
    </div>
  );
});

// ── Video ─────────────────────────────────────────────────────────────────────
registerFreshcartSection('video', (section, _b, colors) => {
  const s = section.settings;
  const { embed, file } = resolveVideo(s);
  if (!embed && !file) return s.videoUrl ? <SectionShell colors={colors} heading={s.heading}><VideoUnsupported /></SectionShell> : null;
  return (
    <SectionShell colors={colors} heading={s.heading}>
      <VideoBody settings={s} radius={t.productCardRadiusPx} background={colors.bgAlt} captionColor={colors.inkMuted} />
    </SectionShell>
  );
});

// ── Map (Freshcart: friendly 12px corners, white card with a light shadow, green button) ─
registerFreshcartSection('map', (section, _b, colors) => {
  const s = section.settings;
  if (!mapEmbedSrc(s)) return null;
  return (
    <SectionShell colors={colors} heading={s.heading} eyebrow={eyebrowText(s)}>
      <MapBody settings={s} look={{
        radius: 12, cardRadius: 12, cardBg: '#FFFFFF', cardInk: colors.ink, cardMuted: colors.inkMuted, cardBorder: colors.border,
        cardShadow: '0 4px 14px rgba(15,23,42,.10)',
        accent: colors.accent, accentInk: colors.accentInk, buttonRadius: t.buttonRadiusPx, button: 'solid',
        fontDisplay: t.fonts.display, fontBody: t.fonts.body, background: colors.bgAlt, ink: colors.ink, muted: colors.inkMuted, frameBorder: colors.border,
      }} />
    </SectionShell>
  );
});

// ── FAQ ───────────────────────────────────────────────────────────────────────
registerFreshcartSection('faq', (section, blocks, colors) => <Faq settings={section.settings} blocks={blocks} colors={colors} />);

// Documents library as cards (cover, name, View, Download).
registerFreshcartSection('documents_grid', (section, _b, colors) => (
  <SectionShell colors={colors} heading={section.settings?.heading}>
    <DocumentsGridSection settings={section.settings} colors={colors as any} />
  </SectionShell>
));

function Faq({ settings: s, blocks, colors }: { settings: Record<string, any>; blocks: { _id?: string; type: string; settings: Record<string, any> }[]; colors: typeof t.colors }) {
  const fromStore = useStoreFaqBlocks(s.source === 'store');
  const items = (s.source === 'store' ? fromStore : blocks).filter(b => b.type === 'faq_item');
  const [open, setOpen] = useState<string | null>(null);
  // Like Shopify, an empty accordion still shows its heading (so the seller sees the section exists) instead of vanishing.
  if (items.length === 0 && !s.heading) return null;
  return (
    <SectionShell colors={colors} heading={s.heading} eyebrow={eyebrowText(s)} align="center">
      {items.length === 0 && <p className="m-0 text-center text-sm" style={{ color: colors.inkMuted }}>{ts('pg.no_questions_added_yet', 'No questions added yet.')}</p>}
      <ul className="mx-auto m-0 flex max-w-[780px] list-none flex-col gap-3 p-0">
        {items.map((b, i) => {
          const id = b._id ?? String(i);
          const isOpen = open === id;
          return (
            <li key={id}><PreviewBlock blockId={id}>
              {/* Same look as the /faqs page accordion: grey card when open, round +/x button. */}
              <div className="sx-faq" style={{ borderRadius: t.productCardRadiusPx, background: isOpen ? colors.bgAlt : colors.bg, border: `1px solid ${isOpen ? 'transparent' : colors.border}`, transition: 'background-color .2s' }}>
                <button type="button" aria-expanded={isOpen} aria-controls={`lb-faq-${id}`} onClick={() => setOpen(isOpen ? null : id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent text-left" style={{ padding: '18px 22px', fontFamily: t.fonts.display, fontSize: 17, fontWeight: 500, color: colors.ink, borderRadius: t.productCardRadiusPx }}>
                  <span>{b.settings.question}</span>
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: isOpen ? colors.selected : colors.bgAlt, color: isOpen ? colors.selectedInk : colors.ink, transition: 'transform .25s, background-color .2s', transform: isOpen ? 'rotate(45deg)' : 'none' }}><Plus size={16} /></span>
                </button>
                {isOpen && <div id={`lb-faq-${id}`} role="region" className="whitespace-pre-line text-[15px] leading-[1.75]" style={{ padding: '0 22px 20px', color: colors.inkMuted }}>{renderRichText(b.settings.answer)}</div>}
              </div>
            </PreviewBlock></li>
          );
        })}
      </ul>
    </SectionShell>
  );
}
