import { renderRichText } from '@/utils/richText';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { healEntities, looksLikeHtml } from '@/utils/healEntities';
import '../gravity-product.css';

/** A tab the seller set once for the whole store (Customize → Product page → Collapsible tab): plain text, shown on every product. */
export interface StoreWideTab { key: string; title: string; content: string; open?: boolean }

function Row({ title, open, children }: { title: string; open: boolean; children: React.ReactNode }) {
  return (
    <details open={open}>
      <summary>{title}</summary>
      <div className="gxp-acc-body">{children}</div>
    </details>
  );
}

/** The product's own tabs (Product form → Tabs) first, then the store-wide tabs, as Gravity accordion rows (a plus that turns into a minus) under the buy box. */
export function GravityProductTabs({ tabs, shared }: { tabs?: { title: string; content: string }[]; shared?: StoreWideTab[] }) {
  const own = (tabs ?? []).filter(x => x.title?.trim() && x.content?.trim());
  const store = (shared ?? []).filter(x => x.title?.trim() && x.content?.trim());
  if (own.length === 0 && store.length === 0) return null;
  return (
    <div className="gxp-acc">
      {own.map((tab, i) => {
        const content = healEntities(tab.content);
        return (
          <Row key={`own-${i}-${tab.title}`} title={tab.title} open={i === 0}>
            {looksLikeHtml(content)
              ? <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} />
              : <div>{renderRichText(content)}</div>}
          </Row>
        );
      })}
      {store.map((tab, i) => (
        <Row key={`store-${tab.key}`} title={tab.title} open={own.length === 0 ? (tab.open ?? i === 0) : tab.open === true}>
          <div style={{ whiteSpace: 'pre-line' }}>{tab.content}</div>
        </Row>
      ))}
    </div>
  );
}
