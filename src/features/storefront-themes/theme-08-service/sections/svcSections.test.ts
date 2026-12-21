import { describe, expect, it } from 'vitest';
import { THEME_MANIFESTS } from '../../themeManifest';
import '../theme.manifest';
import './register';
import { svcCustom } from './svcSections';
import { getRegisteredSvcSectionTypes } from './svcSectionRegistry';
import { SERVICE_ICONS, SERVICE_ICON_OPTIONS } from '../serviceIcons';
import { NEW_THEME_REGISTRY } from '../../registry';

const manifest = THEME_MANIFESTS['theme-08-service'];
const NEW_KEYS = ['svc.services', 'svc.process', 'svc.pricing', 'svc.portfolio', 'svc.before_after', 'svc.areas', 'svc.cta_band'];

describe('Service theme: registration', () => {
  it('is registered with every route and a service description', () => {
    const impl = NEW_THEME_REGISTRY['theme-08-service'];
    expect(impl).toBeTruthy();
    expect(impl.display.name).toBe('Service');
    expect(impl.display.categories).toContain('services');
    expect(impl.display.builtRouteCount).toBe(impl.display.totalRouteCount);
    expect(Object.keys(impl.pages).length).toBeGreaterThanOrEqual(37);
  });
});

describe('Service theme: custom sections', () => {
  it('declares the seven service sections and each has a renderer', () => {
    const defs = manifest.customSections ?? [];
    for (const k of NEW_KEYS) {
      expect(defs.some(d => d.key === k), `manifest ${k}`).toBe(true);
      expect(svcCustom.has(k), `renderer ${k}`).toBe(true);
    }
    for (const d of defs.filter(x => x.key !== 'app.download')) { // the shared App download section is drawn by the theme_section branch, not the svc registry
      expect(d.key.startsWith('svc.'), d.key).toBe(true);
      expect(svcCustom.has(d.key), `renderer for ${d.key}`).toBe(true);
    }
    expect(new Set(defs.map(d => d.key)).size).toBe(defs.length);
  });

  it('stays inside the backend limits (60 fields, 20 blocks, simple keys)', () => {
    for (const d of manifest.customSections ?? []) {
      expect(d.fields.length + (d.block?.fields.length ?? 0), d.key).toBeLessThanOrEqual(60);
      expect(d.initialBlocks ?? 0, d.key).toBeLessThanOrEqual(20);
      for (const f of [...d.fields, ...(d.block?.fields ?? [])]) expect(/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(f.key), `${d.key}.${f.key}`).toBe(true);
    }
  });

  it('a preset only fills fields the section really has', () => {
    for (const d of manifest.customSections ?? []) {
      const sectionKeys = new Set(d.fields.map(f => f.key));
      const blockKeys = new Set((d.block?.fields ?? []).map(f => f.key));
      for (const p of d.presets ?? []) {
        for (const k of Object.keys(p.settings ?? {})) expect(sectionKeys.has(k), `${d.key}/${p.id} setting ${k}`).toBe(true);
        expect((p.blocks ?? []).length, `${d.key}/${p.id} blocks`).toBeLessThanOrEqual(20);
        if (p.blocks?.length) expect(d.block, `${d.key}/${p.id} has blocks but the section has none`).toBeTruthy();
        for (const b of p.blocks ?? []) for (const k of Object.keys(b)) expect(blockKeys.has(k), `${d.key}/${p.id} block field ${k}`).toBe(true);
      }
    }
  });

  it('every icon a preset or default uses exists in the icon list', () => {
    for (const d of (manifest.customSections ?? []).filter(x => NEW_KEYS.includes(x.key))) {
      for (const p of d.presets ?? []) for (const b of p.blocks ?? []) if (typeof b.icon === 'string') expect(SERVICE_ICONS[b.icon], `${d.key}/${p.id} icon ${b.icon}`).toBeTruthy();
    }
    expect(SERVICE_ICON_OPTIONS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(SERVICE_ICON_OPTIONS.map(o => o.value)).size).toBe(SERVICE_ICON_OPTIONS.length);
  });

  it('registers the platform section types the Service pages rely on', () => {
    const types = getRegisteredSvcSectionTypes();
    for (const t of ['hero', 'featured_products', 'theme_section', 'page_content', 'rich_text', 'faq', 'testimonials', 'booking', 'contact_form', 'team_grid', 'stats_counter']) {
      expect(types, t).toContain(t);
    }
  });
});

describe('Service theme: style presets', () => {
  it('offers service-minded looks and each keeps the neutral defaults it does not change', () => {
    const ids = (manifest.styles ?? []).map(s => s.id);
    expect(ids).toEqual(expect.arrayContaining(['clean', 'fresh', 'calm', 'warm', 'studio', 'mono']));
    for (const s of manifest.styles ?? []) {
      expect(s.settings.primaryColor, s.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(s.settings.bgColor, s.id).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
