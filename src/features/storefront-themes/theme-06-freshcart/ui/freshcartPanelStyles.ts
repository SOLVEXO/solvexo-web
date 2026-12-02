import type { CSSProperties } from 'react';
import { freshcartTheme as t } from '../theme.config';

/** Table cell styles shared by Tech data tables (functions, so seller colour changes apply). */
export const freshcartTh = (): CSSProperties => ({ textAlign: 'start', padding: '10px 20px', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', color: '#6B7280', background: '#F9FAFB', borderBottom: `1px solid ${t.colors.border}` });
export const freshcartTd = (): CSSProperties => ({ padding: '14px 20px', whiteSpace: 'nowrap', borderBottom: `1px solid ${t.colors.border}`, verticalAlign: 'top' });
