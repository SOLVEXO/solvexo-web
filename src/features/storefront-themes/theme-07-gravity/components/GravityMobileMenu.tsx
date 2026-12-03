import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Phone, User } from 'lucide-react';
import { cased } from '../../textCase';
import { ts } from '@/utils/tStatic';
import { useStorefront, type ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { GravityDrawer } from '../ui/GravityDrawer';

function Rows({ items, onClose, depth = 0 }: { items: ResolvedStorefrontNavItem[]; onClose: () => void; depth?: number }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <ul className="gx-menu-list" style={depth ? { paddingInlineStart: 16 } : undefined}>
      {items.map(it => {
        const kids = it.children.length > 0;
        const open = openId === it.id;
        return (
          <li key={it.id}>
            <div className="gx-menu-row">
              <NavAnchor link={it.link} navStyle={it.style} onClick={onClose}>{cased('mobile', it.label)}</NavAnchor>
              {kids && (
                <button type="button" className="gx-menu-tog" aria-expanded={open} aria-label={it.label} onClick={() => setOpenId(open ? null : it.id)}>
                  <ChevronDown size={18} aria-hidden />
                </button>
              )}
            </div>
            {kids && (
              <div className={`gx-menu-sub ${open ? 'is-open' : ''}`}>
                <Rows items={it.children} onClose={onClose} depth={depth + 1} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The hamburger menu: a left drawer (full width on phones) with an accordion down to the third level and the contact line pinned at the bottom. */
export function GravityMobileMenu({ open, onClose, items, loggedIn }: { open: boolean; onClose: () => void; items: ResolvedStorefrontNavItem[]; loggedIn: boolean }) {
  const { store } = useStorefront();
  return (
    <GravityDrawer open={open} onClose={onClose} side="left" title={ts('nav.menu', 'Menu')}
      footer={(
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Link to={loggedIn ? '/account' : '/login'} onClick={onClose} className="gx-drawer-close" style={{ width: 36, height: 36 }} aria-label={loggedIn ? ts('nav.account', 'Account') : ts('nav.signIn', 'Sign in')}><User size={16} aria-hidden /></Link>
          {store.contactPhone && <a href={`tel:${store.contactPhone}`} className="gx-drawer-close" style={{ width: 36, height: 36 }} aria-label={ts('ld.callUs', 'Call us')}><Phone size={16} aria-hidden /></a>}
        </div>
      )}>
      <Rows items={items} onClose={onClose} />
    </GravityDrawer>
  );
}
