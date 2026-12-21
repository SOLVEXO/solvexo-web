import { describe, expect, it } from 'vitest';
import { THEME_MANIFESTS } from '../../themeManifest';
import '../theme.manifest';
import './register';
import { svcCustom } from './svcSections';
import { svcCssVars } from '../ui/svcStyle';

const manifest = THEME_MANIFESTS['theme-08-service'];

describe('Service theme: every declared section is drawn', () => {
  it('has a renderer for each customSection key in the manifest', () => {
    const missing = (manifest.customSections ?? []).map(d => d.key).filter(k => k !== 'app.download' && !svcCustom.has(k));
    expect(missing).toEqual([]);
  });

  it('keeps the comparison table, deal banner and feature strip registered', () => {
    for (const k of ['svc.comparison_table', 'svc.deal_banner', 'svc.feature_strip', 'svc.spec_highlights', 'svc.bento_grid', 'svc.image_grid', 'svc.showroom', 'svc.featured_tabs', 'svc.category_tiles', 'svc.brand_strip']) {
      expect(svcCustom.has(k), k).toBe(true);
    }
  });
});

describe('Service theme: corner radius levels', () => {
  it('exposes the three radius levels and the palette vars as CSS variables', () => {
    const vars = svcCssVars() as Record<string, string>;
    for (const k of ['--sv-r-lg', '--sv-r-md', '--sv-r-sm', '--sv-lime', '--sv-surface']) {
      expect(typeof vars[k], k).toBe('string');
    }
  });
});
