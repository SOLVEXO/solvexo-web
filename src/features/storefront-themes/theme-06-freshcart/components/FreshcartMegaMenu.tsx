import { useState } from 'react';
import { cased, textCaseOf } from '../../textCase';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { NavBadge } from '../../navigation/NavBadge';
import { SharedMegaBody, usesSharedMegaLayout, megaPanelStyle, megaWidthStyle, megaSkinStyle, megaSkinAttrs, megaPromoOrder } from '../../navigation/MegaLayouts';
import { buildMegaColumns, isMegaLetter } from '../../navigation/megaNav';
import { MegaPromoCards, isPromoStrip } from '../../navigation/MegaPromoCards';

/** This theme's colours for the picture grid and promo cards. */
const TOK = { ink: '#1F2937', inkMuted: '#6B7280', border: '#E5E7EB', bg: '#ffffff', bgAlt: '#F3F4F6', accent: '#1F2937', accentInk: '#ffffff', radius: 24 };

/** Mega menu like freshcart.pt: parent items on the left (underline slides in on hover), the chosen parent's groups in the middle (a link's arrow fades in on hover), its photo on the right. Always mounted so it can fade in/out. */
export function FreshcartMegaMenu({ items, activeId, onClose }: { items: ResolvedStorefrontNavItem[]; activeId: string | null; onClose: () => void }) {
  const parents = items.filter(i => i.children.length > 0);
  const [hover, setHover] = useState<{ from: string | null; id: string | null }>({ from: null, id: null });
  const visible = activeId !== null && parents.length > 0;
  // a hover choice only counts while the panel stays open on the same parent it was made on
  const picked = hover.from === activeId ? hover.id : null;
  const current = parents.find(i => i.id === (picked ?? activeId)) ?? parents[0];

  const columns = current ? buildMegaColumns(current, 3) : [];

  return (
    <div className={`fc-mega ${visible ? 'is-visible' : ''}`} aria-hidden={!visible}>
      {current && (
        <div data-nav-card className="fc-mega-surface" style={current ? { ...megaWidthStyle(current), ...megaSkinStyle(current) } : undefined} {...(current ? megaSkinAttrs(current) : {})}>
          <div className="flex w-1/5 shrink-0 flex-col gap-7 border-e border-[#E5E7EB] pe-6">
            {parents.map(it => (
              <button key={it.id} type="button" tabIndex={visible ? 0 : -1} className={`fc-parent ${it.id === current.id ? 'is-active' : ''}`}
                style={textCaseOf('menu') ? { textTransform: 'none' } : undefined} onMouseEnter={() => setHover({ from: activeId, id: it.id })} onFocus={() => setHover({ from: activeId, id: it.id })} onClick={() => setHover({ from: activeId, id: it.id })}>
                {cased('menu', it.label)}<NavBadge badge={it.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" />
              </button>
            ))}
            <a href="/search" onClick={onClose} className="fc-pillbtn mt-auto" tabIndex={visible ? 0 : -1} style={{ color: '#6B7280' }}>
              {ts('ld.allCategories', 'All categories')} <ArrowUpRight size={14} aria-hidden />
            </a>
          </div>

          <div className={`flex flex-col ps-10 ${current.imageUrl && !current.promos?.length ? 'w-3/5' : 'flex-1'}`} style={megaPanelStyle(current)}>
          <MegaPromoCards promos={current.promos} side={current.megaPromoSide} slot="top" tokens={TOK} />
          {usesSharedMegaLayout(current) ? <SharedMegaBody item={current} tokens={TOK} /> : <div className="grid grid-cols-2 content-start gap-x-10 gap-y-8 xl:grid-cols-3" style={current.megaColumns ? { gridTemplateColumns: `repeat(${current.megaColumns}, minmax(0, 1fr))` } : undefined}>
            {columns.map(col => (
              <div key={col.id} className="flex flex-col gap-2">
                <NavAnchor link={col.link} navStyle={col.style} onClick={onClose} className="fc-childtitle" style={textCaseOf('megaHeading') ? { textTransform: 'none' } : undefined} tabIndex={visible ? 0 : -1}>{col.title ? cased('megaHeading', col.title) : null}<NavBadge badge={col.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" /></NavAnchor>
                <ul className="m-0 mt-1 flex list-none flex-col gap-2.5 p-0">
                  {col.links.map(l => isMegaLetter(l) ? (
                    <li key={`l-${l.letter}`} className="mt-1 text-xs font-semibold uppercase tracking-wider opacity-60" aria-hidden>{l.letter}</li>
                  ) : (
                    <li key={l.id}>
                      <NavAnchor link={l.link} navStyle={l.style} onClick={onClose} className="fc-grand" tabIndex={visible ? 0 : -1}>
                        {cased('megaLink', l.label)}<NavBadge badge={l.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" /><ArrowRight size={14} className="fc-arrow" aria-hidden />
                      </NavAnchor>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>}
          <MegaPromoCards promos={current.promos} side={current.megaPromoSide} slot="bottom" tokens={TOK} />
          {((current.megaFooter?.link ?? current.link).to || (current.megaFooter?.link ?? current.link).href) && (
            <NavAnchor link={current.megaFooter?.link ?? current.link} navStyle={current.style} onClick={onClose} className="fc-pillbtn mt-10" tabIndex={visible ? 0 : -1}>
              {current.megaFooter?.label ?? ts('ld.viewAllIn', 'View all in {{name}}', { name: current.label })} <ArrowUpRight size={14} aria-hidden />
            </NavAnchor>
          )}
          </div>

          {current.promos?.length && !isPromoStrip(current.megaPromoSide) ? <div className="ps-6" style={megaPromoOrder(current)}><MegaPromoCards promos={current.promos} width={240} tokens={TOK} /></div> : null}
          {current.imageUrl && (
            <div className="w-1/5 shrink-0 ps-5">
              <p className="m-0 mb-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">{ts('ld.featured', 'Featured')}</p>
              <NavAnchor link={current.link} navStyle={current.style} onClick={onClose} className="fc-mega-feature group block no-underline" tabIndex={visible ? 0 : -1}>
                <img src={current.imageUrl} alt="" loading="lazy" className="aspect-[4/3] w-full object-contain p-4 transition duration-500 group-hover:scale-105" />
                <span className="block px-4 pb-4 text-xs font-medium uppercase text-[#1F2937]">{current.label}</span>
              </NavAnchor>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
