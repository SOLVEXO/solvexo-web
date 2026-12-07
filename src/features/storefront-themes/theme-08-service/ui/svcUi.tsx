import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Star, XCircle } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { svcTheme as t } from '../theme.config';
import { svcButtonStyle } from './svcStyle';

type Variant = 'primary' | 'outline' | 'dark';

export function SvcButton({ variant = 'primary', small, block, loading, style, className = '', children, type = 'button', disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; block?: boolean; loading?: boolean; style?: CSSProperties; children?: ReactNode }) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}
      className={`sv-btn ${small ? 'sv-btn-sm' : ''} ${block ? 'sv-btn-block' : ''} ${className}`.trim()}
      style={{ ...svcButtonStyle(variant), borderRadius: t.buttonRadiusPx, fontFamily: t.fonts.body, ...style }}>
      {children}
    </button>
  );
}

export function SvcLinkButton({ to, variant = 'primary', small, block, children, style }: { to: string; variant?: Variant; small?: boolean; block?: boolean; children: ReactNode; style?: CSSProperties }) {
  return (
    <Link to={to} className={`sv-btn ${small ? 'sv-btn-sm' : ''} ${block ? 'sv-btn-block' : ''}`.trim()} style={{ ...svcButtonStyle(variant), borderRadius: t.buttonRadiusPx, fontFamily: t.fonts.body, ...style }}>{children}</Link>
  );
}

/** Page container with the theme's width and side padding. */
export function SvcBox({ children, narrow, padY = true }: { children: ReactNode; narrow?: boolean; padY?: boolean }) {
  return <div className="mx-auto" style={{ maxWidth: narrow ? 860 : t.layout.maxWidth, padding: `${padY ? 'clamp(20px, 3vw, 40px)' : '0'} ${t.layout.containerPadX}`, fontFamily: t.fonts.body, color: t.colors.ink }}>{children}</div>;
}

export function SvcBreadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label={ts('pg.breadcrumb', 'Breadcrumb')} className="mb-3 flex flex-wrap items-center gap-1 text-xs" style={{ color: t.colors.inkMuted }}>
      {items.map((it, i) => (
        <span key={`${it.label}-${i}`} className="inline-flex items-center gap-1">
          {it.to ? <Link to={it.to} className="no-underline hover:underline" style={{ color: t.colors.ink }}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          {i < items.length - 1 && <ChevronRight size={12} aria-hidden className="sv-flip-rtl" />}
        </span>
      ))}
    </nav>
  );
}

export function SvcPageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <h1 className="sv-page-title m-0" style={{ fontFamily: t.fonts.display }}>{children}</h1>
      {aside}
    </div>
  );
}

/** Five stars; `value` can be fractional (rounded to the nearest whole star). */
export function SvcStars({ value, count, size = 13 }: { value: number; count?: number; size?: number }) {
  const full = Math.round(Math.max(0, Math.min(5, value)));
  return (
    <span className="inline-flex items-center gap-1.5" role="img" aria-label={ts('pg.rated_out_of_5', 'Rated {{value}} out of 5', { value: Number(value.toFixed(1)) })}>
      <span className="inline-flex gap-0.5">
        {[0, 1, 2, 3, 4].map(i => <Star key={i} size={size} aria-hidden fill={i < full ? t.colors.star : t.colors.starOff} stroke="none" />)}
      </span>
      {count != null && <span className="text-xs" style={{ color: t.colors.inkMuted }}>{ts('pg.reviews_count', 'Reviews ({{count}})', { count })}</span>}
    </span>
  );
}

export function SvcStock({ inStock }: { inStock: boolean }) {
  const Icon = inStock ? CheckCircle2 : XCircle;
  const color = inStock ? t.colors.success : t.colors.danger;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color }}>
      <Icon size={13} aria-hidden />{inStock ? ts('pg.in_stock', 'In stock') : ts('pg.check_availability', 'Check availability')}
    </span>
  );
}

export function SvcEmpty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="sv-empty grid place-items-center gap-3 px-6 py-16 text-center" style={{ background: t.colors.bgAlt, borderRadius: 'var(--sv-r-lg)' }}>
      <span aria-hidden className="sv-empty-orb" />
      <p className="m-0 text-xl font-bold" style={{ fontFamily: t.fonts.display }}>{title}</p>
      {text && <p className="m-0 max-w-[420px] text-sm" style={{ color: t.colors.inkMuted }}>{text}</p>}
      {action}
    </div>
  );
}

export function SvcError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="grid place-items-center gap-4 px-6 py-14 text-center">
      <p className="m-0 text-base" style={{ color: t.colors.inkMuted }}>{message}</p>
      {onRetry && <SvcButton onClick={onRetry}>{ts('checkout.tryAgain', 'Try again')}</SvcButton>}
    </div>
  );
}

export function SvcSkeleton({ h = 96, rows = 1 }: { h?: number; rows?: number }) {
  return <div aria-busy="true" aria-label={ts('pg.loading', 'Loading')} className="flex flex-col gap-3">{Array.from({ length: rows }).map((_, i) => <div key={i} className="animate-pulse" style={{ height: h, background: t.colors.bgAlt, borderRadius: 'var(--sv-r-md)' }} />)}</div>;
}
