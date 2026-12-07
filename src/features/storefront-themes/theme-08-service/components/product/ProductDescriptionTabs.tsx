import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { renderRichText } from '@/utils/richText';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { healEntities, looksLikeHtml } from '@/utils/healEntities';
import { baseTheme as t } from '../../theme.base';
import { svcTheme } from '../../theme.config';

export interface DescriptionTab { key: string; title: string; content: string; html: boolean; node?: ReactNode }

const HAS_HTML = /<\/?[a-z][\s\S]*>/i;

const RICH_CSS = `
.sv-rich{font-size:14px;line-height:1.75}
.sv-rich h1,.sv-rich h2,.sv-rich h3{margin:18px 0 6px;font-weight:600;line-height:1.3;color:inherit}
.sv-rich h2{font-size:20px}.sv-rich h3{font-size:17px}
.sv-rich p{margin:0 0 10px}
.sv-rich ul,.sv-rich ol{margin:0 0 10px;padding-inline-start:22px}
.sv-rich ul{list-style:disc}.sv-rich ol{list-style:decimal}
.sv-rich a{text-decoration:underline}.sv-rich img{max-width:100%;height:auto}
`;

/** Seller-written text: HTML from the rich editor is cleaned first; older plain text keeps its line breaks. */
function Body({ content: raw, html, node }: { content: string; html: boolean; node?: ReactNode }): ReactNode {
  if (node) return <>{node}</>;
  const content = html ? healEntities(raw) : raw; // text saved while the editor escaped it again on every keystroke
  if (html && (HAS_HTML.test(content) || looksLikeHtml(content))) return <div className="sv-rich" dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} />;
  if (html) return <div className="sv-rich">{renderRichText(content)}</div>;
  return <div className="sv-rich" style={{ whiteSpace: 'pre-line' }}>{content}</div>;
}

/** Description, the product's own tabs and the store-wide tabs, as one tab bar (Shopify's product tabs). */
export function ProductDescriptionTabs({ tabs, heading }: { tabs: DescriptionTab[]; heading?: string }) {
  const { t: tr } = useTranslation('storefront');
  const [active, setActive] = useState(tabs[0]?.key ?? '');
  const [open, setOpen] = useState<string[]>(() => (tabs[0] ? [tabs[0].key] : []));
  const base = useId();
  if (tabs.length === 0) return null;
  const current = tabs.find(x => x.key === active) ?? tabs[0];
  const color = { color: t.colors.inkMuted };

  if (tabs.length === 1) {
    return (
      <div style={{ fontFamily: t.fonts.body, ...color }}>
        <style>{RICH_CSS}</style>
        {heading?.trim() && <h2 className="m-0 mb-3 text-lg font-semibold" style={{ color: t.colors.ink }}>{heading}</h2>}
        <Body content={current.content} html={current.html} node={current.node} />
      </div>
    );
  }

  if (svcTheme.productTabs === 'accordion') {
    return (
      <div style={{ fontFamily: t.fonts.body, borderTop: `1px solid ${t.colors.border}` }}>
        <style>{RICH_CSS}</style>
        {tabs.map(tab => {
          const on = open.includes(tab.key);
          return (
            <div key={tab.key} style={{ borderBottom: `1px solid ${t.colors.border}` }}>
              <h3 className="m-0">
                <button type="button" id={`${base}-${tab.key}`} aria-expanded={on} aria-controls={`${base}-${tab.key}-panel`}
                  onClick={() => setOpen(o => (o.includes(tab.key) ? o.filter(k => k !== tab.key) : [...o, tab.key]))}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-0 py-4 text-start text-base font-semibold"
                  style={{ fontFamily: t.fonts.display, color: t.colors.ink }}>
                  {tab.title}
                  <ChevronDown size={18} aria-hidden style={{ transition: 'transform .2s', transform: on ? 'rotate(180deg)' : 'none' }} />
                </button>
              </h3>
              {on && <div id={`${base}-${tab.key}-panel`} role="region" aria-labelledby={`${base}-${tab.key}`} className="pb-4" style={color}><Body content={tab.content} html={tab.html} node={tab.node} /></div>}
            </div>
          );
        })}
      </div>
    );
  }

  const move = (e: KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    const isRtl = document.documentElement.dir === 'rtl';
    const next = tabs[(i + (isRtl ? -dir : dir) + tabs.length) % tabs.length];
    setActive(next.key);
    document.getElementById(`${base}-${next.key}`)?.focus();
  };

  return (
    <div style={{ fontFamily: t.fonts.body }}>
      <style>{RICH_CSS}</style>
      <div role="tablist" aria-label={tr('product.details', 'Product details')} className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab, i) => {
          const on = tab.key === current.key;
          return (
            <button key={tab.key} id={`${base}-${tab.key}`} role="tab" type="button" aria-selected={on} aria-controls={`${base}-panel`} tabIndex={on ? 0 : -1}
              onClick={() => setActive(tab.key)} onKeyDown={e => move(e, i)}
              className="cursor-pointer border-0 px-5 py-2 text-sm font-bold"
              style={{ fontFamily: t.fonts.display, color: on ? 'var(--sv-lime-ink, #0B1B3A)' : t.colors.ink, background: on ? 'var(--sv-lime, #C6F36B)' : t.colors.bgAlt, borderRadius: 9999 }}>
              {tab.title}
            </button>
          );
        })}
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-${current.key}`} style={color}>
        <Body content={current.content} html={current.html} node={current.node} />
      </div>
    </div>
  );
}
