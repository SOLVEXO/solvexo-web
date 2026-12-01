/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { LayoutGridSection } from '../../LayoutGridSection';
import { DocumentsGridSection } from '@/features/storefront-themes/core/documents/DocumentsGrid';
import { useState } from 'react';
import { CardOverridesProvider } from '../../core/product/cardOverrides';
import { Plus } from 'lucide-react';
import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../previewInspector';
import { eyebrowText } from '../../sectionCopy';
import { useStoreFaqBlocks } from '../../useStoreFaqBlocks';
import { baseTheme as t } from '../theme.base';
import { registerLedupSection } from './ledupSectionRegistry';
import { SectionShell } from './SectionShell';
import { MulticolumnSection } from './shared/MulticolumnSection';
import { LogoListSection } from './shared/LogoListSection';
import { MarqueeSection } from './shared/MarqueeSection';
import { CustomHtmlSection } from './shared/CustomHtmlSection';
import { ImageBannerSection } from './shared/ImageBannerSection';
import { CollectionListSection } from './shared/CollectionListSection';
import { GalleryGridSection } from './shared/GalleryGridSection';
import { StoreLocationsSection } from './shared/StoreLocationsSection';
import { ContactFormSection } from './shared/ContactFormSection';
import { RelatedProductsSection } from './shared/RelatedProductsSection';
import { FeatureListSection } from './shared/FeatureListSection';
import { PromoCardsSection } from './shared/PromoCardsSection';
import { CollectionColumnsSection } from './shared/CollectionColumnsSection';
import { ImageMosaicSection } from './shared/ImageMosaicSection';
import { TeamGridSection } from './shared/TeamGridSection';
import { StatsCounterSection } from './shared/StatsCounterSection';
import { ts } from '@/utils/tStatic';
import { VideoEmbed, VideoUnsupported, videoStill, isDirectVideo } from '../../VideoEmbed';

registerLedupSection('multicolumn', (section, blocks, colors) => <MulticolumnSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('image_mosaic', (section, blocks, colors) => <ImageMosaicSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('collection_columns',(section, blocks, colors) => <CollectionColumnsSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('promo_cards',(section, blocks, colors) => <PromoCardsSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('logo_list',(section, blocks, colors) => <LogoListSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('marquee', (section, blocks, colors) => <MarqueeSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('custom_html', (section, blocks, colors) => <CustomHtmlSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('image_banner', (section, blocks, colors) => <ImageBannerSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('collection_list', (section, blocks, colors) => <CollectionListSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('gallery_grid', (section, blocks, colors) => <GalleryGridSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('layout_grid', (section, blocks, colors) => <LayoutGridSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('store_locations', (section, blocks, colors) => <StoreLocationsSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('contact_form', (section, blocks, colors) => <ContactFormSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('related_products', (section, blocks, colors) => <CardOverridesProvider settings={section.settings}><RelatedProductsSection section={section} blocks={blocks} colors={colors} /></CardOverridesProvider>);
registerLedupSection('feature_list', (section, blocks, colors) => <FeatureListSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('team_grid', (section, blocks, colors) => <TeamGridSection section={section} blocks={blocks} colors={colors} />);
registerLedupSection('stats_counter', (section, blocks, colors) => <StatsCounterSection section={section} blocks={blocks} colors={colors} />);
// ── Divider ───────────────────────────────────────────────────────────────────
registerLedupSection('divider', (section, _b, colors) => {
  const h = Math.min(160, Math.max(0, Number(section.settings.height) || 32));
  return (
    <div style={{ padding: `0 ${t.layout.containerPadX}`, height: h, display: 'flex', alignItems: 'center' }}>
      {section.settings.style !== 'space' && <hr className="mx-auto w-full border-0 border-t" style={{ maxWidth: t.layout.maxWidth, borderColor: colors.border }} />}
    </div>
  );
});

// ── Video ─────────────────────────────────────────────────────────────────────
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return vm ? `https://player.vimeo.com/video/${vm[1]}` : null;
}
registerLedupSection('video', (section, _b, colors) => {
  const s = section.settings;
  const ratio = s.aspectRatio === '4:3' ? '4 / 3' : s.aspectRatio === '1:1' ? '1 / 1' : '16 / 9';
  const embed = s.videoUrl ? embedUrl(String(s.videoUrl)) : null;
  const src = s.videoFileUrl || (!embed && isDirectVideo(String(s.videoUrl ?? '')) ? s.videoUrl : null);
  if (!embed && !src) return s.videoUrl ? <SectionShell colors={colors} heading={s.heading}><VideoUnsupported /></SectionShell> : null;
  return (
    <SectionShell colors={colors} heading={s.heading}>
      <div className="mx-auto max-w-[960px] overflow-hidden" style={{ aspectRatio: ratio, borderRadius: t.productCardRadiusPx, background: colors.bgAlt }}>
        {embed ? <VideoEmbed src={embed} title={s.heading || ts('pg.word_video', 'Video')} />
          : <video src={videoStill(String(src))} controls playsInline preload="metadata" className="size-full object-cover"><track kind="captions" /></video>}
      </div>
    </SectionShell>
  );
});

// ── FAQ ───────────────────────────────────────────────────────────────────────
registerLedupSection('faq', (section, blocks, colors) => <Faq settings={section.settings} blocks={blocks} colors={colors} />);

// Documents library as cards (cover, name, View, Download).
registerLedupSection('documents_grid', (section, _b, colors) => (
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
