import type { CSSProperties } from 'react';
import { svcTheme as t } from '../theme.config';

/** Table cell styles shared by Svc data tables (functions, so seller colour changes apply). */
export const svcTh = (): CSSProperties => ({ textAlign: 'start', padding: '12px 24px', fontSize: 12, fontWeight: 600, color: t.colors.inkMuted, background: 'transparent', borderBottom: `1px solid ${t.colors.border}` });
export const svcTd = (): CSSProperties => ({ padding: '18px 24px', borderBottom: `1px solid ${t.colors.border}`, verticalAlign: 'top' });
