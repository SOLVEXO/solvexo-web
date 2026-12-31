/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useId } from 'react';
import type { Block } from '@/api/services/storefrontTypes';
import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../previewInspector';
import { useJsonLd } from '../../core/hooks/useJsonLd';

/** One group of questions beside a photo, like the real theme's FAQ page. Add one section per group and alternate the photo side. */
export function GravityFaqGroup({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const id = useId();
  const image = typeof s.imageUrl === 'string' && s.imageUrl.startsWith('https://') ? s.imageUrl : '';
  const items = blocks.map((b, i) => ({ id: String(b._id ?? i), q: String((b.settings as any)?.question ?? '').trim(), a: String((b.settings as any)?.answer ?? '').trim() })).filter(x => x.q);
  useJsonLd(`faq-${id}`, items.some(x => x.a) ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.filter(x => x.a).map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) } : null);
  if (items.length === 0) return null;
  const num = (v: unknown, d: number) => (typeof v === 'number' && v >= 0 && v <= 300 ? v : d);
  return (
    <section className="gxh-sec" style={{ paddingTop: num(s.spacingTop, 30), paddingBottom: num(s.spacingBottom, 30) }}>
      <div className="gxh-wrap">
        <div className={`gxfq ${image ? 'has-img' : ''} ${s.imageSide === 'right' ? 'is-right' : ''}`}>
          {image && <img className="gxfq-img" src={image} alt="" loading="lazy" decoding="async" />}
          <div className="gxfq-body">
            {s.heading && <h2>{String(s.heading)}</h2>}
            {items.map(x => (
              <PreviewBlock key={x.id} blockId={x.id}>
                <details>
                  <summary>{x.q}<i aria-hidden>+</i></summary>
                  <p>{renderRichText(x.a)}</p>
                </details>
              </PreviewBlock>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
