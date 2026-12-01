import { useMemo } from 'react';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { fashionTheme as t } from '../../theme.config';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';

export function CustomHtmlSection({ section, colors }: SharedSectionProps) {
  const html = useMemo(() => sanitizeHtml(String(section.settings.html ?? '')), [section.settings.html]);
  if (!html) return null;
  return (
    <SectionShell colors={colors}>
      <>
        <style>{'.sx-html :is(h1,h2,h3,h4,h5,h6){font-family:var(--sx-display)}'}</style>
        <div className="sx-html" style={{ color: colors.ink, ['--sx-display' as string]: t.fonts.display }} dangerouslySetInnerHTML={{ __html: html }} />
      </>
    </SectionShell>
  );
}
