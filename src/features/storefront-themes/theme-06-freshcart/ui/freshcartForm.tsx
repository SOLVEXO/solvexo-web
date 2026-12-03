import { useId, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { freshcartTheme as t } from '../theme.config';
import { freshcartButtonStyle, freshcartControlStyle } from './freshcartStylePort';

/* Form kit for the Tech checkout and customer pages. Same names and props as the shared storefront kit, drawn in Tech's own
   look (square-ish corners, blue accent, pill buttons). Colours, radii and fonts all come from `freshcartTheme`. */

const controlStyle = freshcartControlStyle;

/** Marked words in a heading (`*word*`) are only an accent in other themes; Tech prints the plain text. */
export function AccentText({ text }: { text: string; size?: string; accent?: string }) {
  return <>{text.replace(/\*/g, '')}</>;
}

/** Page container with the theme's width + side padding. */
export function Page({ children, narrow, wide, padY = true }: { children: ReactNode; narrow?: boolean; wide?: boolean; padY?: boolean }) {
  return <div className="mx-auto" style={{ maxWidth: narrow ? 560 : wide ? 1440 : t.layout.maxWidth, padding: `${padY ? 'clamp(24px, 3vw, 44px)' : '0'} ${t.layout.containerPadX}`, fontFamily: t.fonts.body, color: t.colors.ink }}>{children}</div>;
}

export function PageTitle({ children, subtitle, actions }: { children: ReactNode; accent?: string; subtitle?: ReactNode; actions?: ReactNode }) {
  // Freshcart look: every customer page opens with the bronze banner, white title on it.
  return (
    <header className="fc-copper-gradient mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-8 text-white sm:rounded-[50px] sm:px-12 sm:py-12">
      <div className="min-w-0">
        <h1 className="m-0 text-[clamp(26px,4vw,48px)] font-light leading-tight tracking-normal text-white" style={{ fontFamily: t.fonts.display }}>{typeof children === 'string' ? children.replace(/\*/g, '') : children}</h1>
        {subtitle && <p className="m-0 mt-2 max-w-[620px] text-sm text-white/85">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}

/** Bordered surface; `tone="soft"` uses the soft blue panel colour instead of a border. */
export function Card({ children, tone = 'line', pad = true, style, className = '' }: { children: ReactNode; tone?: 'line' | 'soft'; pad?: boolean; style?: CSSProperties; className?: string }) {
  return <div className={className} style={{ borderRadius: 24, padding: pad ? 'clamp(18px, 2.2vw, 28px)' : 0, background: tone === 'soft' ? '#F3F4F6' : '#fff', border: 'none', boxShadow: tone === 'soft' ? 'none' : '0 8px 40px rgba(75,66,59,.06)', ...style }}>{children}</div>;
}

interface FieldProps { label: string; hint?: ReactNode; error?: string | null; required?: boolean; children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }
/** Label + control + hint/error, wired for screen readers. */
export function Field({ label, hint, error, required, children }: FieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold">{label}{required && <span aria-hidden style={{ color: t.colors.danger }}> *</span>}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined })}
      {(error || hint) && <p id={`${id}-note`} role={error ? 'alert' : undefined} className="m-0 text-xs" style={{ color: error ? t.colors.danger : t.colors.inkMuted }}>{error ?? hint}</p>}
    </div>
  );
}

export function TextInput({ invalid, style, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...rest} style={{ ...controlStyle(invalid), ...style }} />;
}

/** theme-1 floating-label input: underline only, label floats up on focus / when filled. Must be used inside `FloatingField`. */
export function FloatingInput({ invalid, style, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const border = invalid ? 'border-red-400 focus:border-red-500' : 'border-gray-300 focus:border-green-600';
  return <input {...rest} placeholder={rest.placeholder ?? ' '} className={`peer w-full border-0 border-b-2 bg-transparent px-0 pb-1 pt-5 text-sm text-gray-900 outline-none transition-colors ${border} ${className ?? ''}`.trim()} style={style} />;
}

interface FloatingFieldProps { label: string; hint?: ReactNode; error?: string | null; required?: boolean; children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }
/** theme-1 floating label + underline control + hint/error, wired for screen readers. */
export function FloatingField({ label, hint, error, required, children }: FloatingFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        {children({ id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined })}
        <label htmlFor={id} className="pointer-events-none absolute start-0 top-4 text-sm text-gray-500 transition-all peer-focus:top-0 peer-focus:text-xs peer-focus:text-green-600 peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs">
          {label}{required && <span aria-hidden style={{ color: t.colors.danger }}> *</span>}
        </label>
      </div>
      {(error || hint) && <p id={`${id}-note`} role={error ? 'alert' : undefined} className="m-0 text-xs" style={{ color: error ? t.colors.danger : t.colors.inkMuted }}>{error ?? hint}</p>}
    </div>
  );
}
export function SelectInput({ invalid, style, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select {...rest} style={{ ...controlStyle(invalid), ...style }}>{children}</select>;
}
export function TextArea({ invalid, style, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} style={{ ...controlStyle(invalid), minHeight: 88, resize: 'vertical', ...style }} />;
}

/** Inline message: info / success / error. Errors use role="alert". */
export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'success' | 'error'; children: ReactNode; action?: ReactNode }) {
  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;
  const color = tone === 'error' ? t.colors.danger : tone === 'success' ? t.colors.success : t.colors.accent;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className="flex items-start gap-3 px-4 py-3 text-sm" style={{ borderRadius: t.fieldRadiusPx, background: `color-mix(in srgb, ${color} 9%, transparent)`, color: t.colors.ink }}>
      <Icon size={18} style={{ color, flexShrink: 0, marginTop: 1 }} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center gap-3 px-6 py-14 text-center" style={{ background: '#F9FAFB', borderRadius: 24 }}>
      {icon && <span className="grid size-14 place-items-center rounded-full" style={{ background: t.colors.bg }}>{icon}</span>}
      <p className="m-0 text-lg font-medium">{title}</p>
      {text && <p className="m-0 max-w-[420px] text-sm" style={{ color: t.colors.inkMuted }}>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="grid place-items-center gap-4 px-6 py-12 text-center">
      <p className="m-0 text-base" style={{ color: t.colors.inkMuted }}>{message}</p>
      {onRetry && <PillButton onClick={onRetry}>{ts('checkout.tryAgain', 'Try again')}</PillButton>}
    </div>
  );
}

export function SkeletonBlock({ h = 96, rows = 1 }: { h?: number; rows?: number }) {
  return <div aria-busy="true" className="flex flex-col gap-3">{Array.from({ length: rows }).map((_, i) => <div key={i} className="animate-pulse" style={{ height: h, background: t.colors.bgAlt }} />)}</div>;
}

/** Filled / outline pill button for forms. */
export function PillButton({ children, variant = 'primary', loading, full, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost'; loading?: boolean; full?: boolean }) {
  const style: CSSProperties = variant === 'ghost' ? { background: 'transparent', color: t.colors.ink, borderColor: 'transparent' } : freshcartButtonStyle(variant === 'outline' ? 'outline' : 'primary');
  return (
    <button type="button" {...rest} data-variant={variant === 'outline' ? 'outline' : variant === 'ghost' ? 'ghost' : 'primary'} disabled={rest.disabled || loading} aria-busy={loading || undefined} className={`lb-btn ${full ? 'lb-btn-block' : ''} ${rest.className ?? ''}`.trim()} style={{ ...style, borderRadius: t.buttonRadiusPx, fontFamily: t.fonts.body, ...rest.style }}>
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden />}{children}
    </button>
  );
}

export function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-3 pb-3" style={{ borderBottom: '1px solid #1F293733' }}><h2 className="m-0 text-[22px] font-medium" style={{ fontFamily: t.fonts.display, color: '#1F2937' }}>{children}</h2>{action}</div>;
}

export function Spinner({ label = ts('pg.loading', 'Loading') }: { label?: string }) {
  return <div role="status" aria-label={label} className="grid place-items-center py-16"><Loader2 size={26} className="animate-spin" style={{ color: t.colors.inkMuted }} /></div>;
}

/** Square status chip. */
export function StatusPill({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'warn' | 'bad'; children: ReactNode }) {
  const c = tone === 'good' ? t.colors.success : tone === 'bad' ? t.colors.danger : tone === 'warn' ? t.colors.warning : t.colors.inkMuted;
  return <span className="inline-block px-2.5 py-0.5 text-xs font-semibold" style={{ background: `color-mix(in srgb, ${c} 14%, transparent)`, color: c, borderRadius: t.badgeRadiusPx }}>{children}</span>;
}
