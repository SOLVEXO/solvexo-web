import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { baseTheme as t } from '../theme.base';
import { buttonLook, ctaLook } from './buttonLook';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  variant?: 'primary' | 'outline';
  children?: ReactNode;
  fullWidth?: boolean;
  loading?: boolean;
  /** Pill with the sliding arrow chip (hero / section calls to action). */
  arrow?: boolean;
  style?: CSSProperties;
}


export function FreshcartArrowButton({ variant = 'primary', children, fullWidth, loading, arrow, style, type = 'button', disabled, className, ...rest }: Props) {
  const look = buttonLook(variant);
  const width: CSSProperties = fullWidth || t.buttonWidth === 'full' ? { width: '100%' } : {};
  if (arrow) {
    const cta = ctaLook(variant);
    return (
      <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} {...rest} className={`lb-cta ${className ?? ''}`} style={{ ...cta.button, ...width, ...style }}>
        <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
        <span className="lb-cta-icon" style={cta.chip}><ArrowUpRight size={16} className="lb-flip-rtl" /></span>
      </button>
    );
  }
  return <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} {...rest} className={`lb-pill ${className ?? ''}`} style={{ ...look, ...width, ...style }}>{children}</button>;
}
