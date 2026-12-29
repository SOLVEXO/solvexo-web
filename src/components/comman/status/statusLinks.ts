import { CircleHelp, Home, LayoutDashboard, Mail, Package, ShoppingBag, Tag, Users, Wallet, type LucideIcon } from 'lucide-react';
import { hostMode } from '@/utils/platformHost';

export interface StatusLink { label: string; path: string; icon: LucideIcon }

/** The store id in a seller workspace address (`/store/:id/...`, optionally behind a country prefix). */
export function storeIdFromPath(pathname: string): string | null {
  return /^\/(?:[a-z]{2}\/)?store\/([^/?#]+)/.exec(pathname)?.[1] ?? null;
}

/** Places that make sense to offer from a status screen, for whoever is looking at this address. */
export function statusLinks(pathname: string): StatusLink[] {
  const storeId = storeIdFromPath(pathname);
  if (storeId) {
    const base = `/store/${storeId}`;
    return [
      { label: 'Dashboard', path: `${base}/dashboard`, icon: LayoutDashboard },
      { label: 'Orders', path: `${base}/orders`, icon: ShoppingBag },
      { label: 'Products', path: `${base}/products`, icon: Package },
      { label: 'Help', path: `${base}/help`, icon: CircleHelp },
    ];
  }
  const mode = hostMode();
  const admin = mode === 'superadmin' ? '' : '/admin';
  if (mode === 'superadmin' || /^\/admin(\/|$)/.test(pathname)) {
    return [
      { label: 'Dashboard', path: admin || '/', icon: LayoutDashboard },
      { label: 'Clients', path: `${admin}/clients`, icon: Users },
      { label: 'Finance', path: `${admin}/finance`, icon: Wallet },
    ];
  }
  if (mode === 'seller') return [];
  return [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Pricing', path: '/pricing', icon: Tag },
    { label: 'FAQ', path: '/faq', icon: CircleHelp },
    { label: 'Contact', path: '/contact-us', icon: Mail },
  ];
}

/** Where "Go to dashboard" leads from this address. */
export function homePath(pathname: string): { path: string; label: string } {
  const storeId = storeIdFromPath(pathname);
  if (storeId) return { path: `/store/${storeId}/dashboard`, label: 'Go to dashboard' };
  const mode = hostMode();
  if (mode === 'superadmin') return { path: '/', label: 'Go to dashboard' };
  if (/^\/admin(\/|$)/.test(pathname)) return { path: '/admin', label: 'Go to dashboard' };
  if (mode === 'seller') return { path: '/login', label: 'Go to sign in' };
  return { path: '/', label: 'Go to the home page' };
}
