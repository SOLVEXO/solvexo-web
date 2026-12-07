/* eslint-disable react-refresh/only-export-components -- this module registers renderers as a side effect */
import { applyBlockStyle } from '../../blockStyle';
import { useRef, useState, type ReactNode } from 'react';
import { BadgeCheck } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { EditableText } from '../../inlineEdit';
import type { BaseColors } from '../theme.base';
import { svcTheme as t } from '../theme.config';
import { BlockLink, DealButton, SvcSectionShell, svcCustom } from './svcSections';

const text = (v: unknown) => (typeof v === 'string' ? v : '');
const blocksOf = (blocks: Block[]) => blocks.filter(b => b.type === 'theme_block');
const num = (v: unknown, lo: number, hi: number, fallback: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : fallback; };

import { iconOf } from '../serviceIcons';

function IconDisc({ name }: { name: unknown; colors?: BaseColors }) {
  const Icon = iconOf(name);
  return <span className="grid size-12 shrink-0 place-items-center" style={{ background: t.colors.highlight, color: t.colors.highlightInk, borderRadius: 'var(--sv-r-sm)' }}><Icon size={22} aria-hidden /></span>;
}

const cardStyle = (colors: BaseColors): React.CSSProperties => ({ background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 'var(--sv-r-lg)' });
const Intro = ({ s, colors }: { s: Record<string, unknown>; colors: BaseColors }) => text(s.intro) ? <p className="m-0 mb-8 max-w-[640px] text-base leading-relaxed" style={{ color: colors.inkMuted }}>{text(s.intro)}</p> : null;

// ── Service cards: what you do, a price line, a link (typed by the seller; the live booking list is the "Book an appointment" section) ──────────
svcCustom.set('svc.services', (section, blocks, colors) => {
  const items = blocksOf(blocks).filter(b => text(b.settings.title));
  if (items.length === 0) return null;
  const cols = num(section.settings.columns, 1, 4, 3);
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <Intro s={section.settings} colors={colors} />
      <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(auto-fill,minmax(min(100%,${cols >= 4 ? 220 : cols === 3 ? 280 : cols === 2 ? 420 : 900}px),1fr))` }}>
        {items.map((b, i) => applyBlockStyle((
          <BlockLink key={b._id ?? i} block={b} className="sv-lift group flex h-full flex-col gap-4 p-7 no-underline" style={{ ...cardStyle(colors), color: colors.ink }}>
            {text(b.settings.imageUrl)
              ? <img src={text(b.settings.imageUrl)} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" style={{ borderRadius: t.imageRadiusPx }} />
              : <IconDisc name={b.settings.icon} colors={colors} />}
            <div className="min-w-0 flex-1">
              <h3 className="m-0 text-lg font-semibold leading-snug" style={{ fontFamily: t.fonts.display }}>{text(b.settings.title)}</h3>
              {text(b.settings.text) && <p className="m-0 mt-2 text-sm leading-relaxed" style={{ color: colors.inkMuted }}>{text(b.settings.text)}</p>}
            </div>
            {(text(b.settings.price) || text(b.settings.duration)) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm" style={{ borderColor: colors.border }}>
                {text(b.settings.price) && <b style={{ color: colors.ink }}><bdi>{text(b.settings.price)}</bdi></b>}
                {text(b.settings.duration) && <span style={{ color: colors.inkMuted }}><bdi>{text(b.settings.duration)}</bdi></span>}
              </div>
            )}
            {text(b.settings.buttonLabel) && <span className="text-sm font-semibold" style={{ color: colors.accent }}>{text(b.settings.buttonLabel)} →</span>}
          </BlockLink>
        ), b.settings.style))}
      </div>
    </SvcSectionShell>
  );
});

// ── How it works: numbered steps ────────────────────────────────────────────────────────────────────────────
svcCustom.set('svc.process', (section, blocks, colors) => {
  const steps = blocksOf(blocks).filter(b => text(b.settings.title));
  if (steps.length === 0) return null;
  const vertical = text(section.settings.layout) === 'vertical';
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <Intro s={section.settings} colors={colors} />
      <ol className={`m-0 grid list-none gap-6 p-0 ${vertical ? 'max-w-[720px]' : 'sm:grid-cols-2 lg:[grid-template-columns:repeat(var(--sv-steps),minmax(0,1fr))]'}`} style={{ ['--sv-steps' as string]: Math.min(steps.length, 5) }}>
        {steps.map((b, i) => applyBlockStyle((
          <li key={b._id ?? i} className={`flex gap-4 ${vertical ? '' : 'flex-col'}`}>
            <span dir="ltr" className="grid size-11 shrink-0 place-items-center text-base font-semibold" style={{ background: t.colors.highlight, color: t.colors.highlightInk, borderRadius: '9999px' }}>{i + 1}</span>
            <div>
              <h3 className="m-0 text-lg font-semibold" style={{ fontFamily: t.fonts.display }}>{text(b.settings.title)}</h3>
              {text(b.settings.text) && <p className="m-0 mt-2 text-sm leading-relaxed" style={{ color: colors.inkMuted }}>{text(b.settings.text)}</p>}
            </div>
          </li>
        ), b.settings.style))}
      </ol>
    </SvcSectionShell>
  );
});

// ── Pricing plans: one card per package, features one per line ───────────────────────────────────────────────
svcCustom.set('svc.pricing', (section, blocks, colors) => {
  const plans = blocksOf(blocks).filter(b => text(b.settings.name));
  if (plans.length === 0) return null;
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <Intro s={section.settings} colors={colors} />
      <div className="grid items-stretch gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))]">
        {plans.map((b, i) => {
          const hot = b.settings.highlighted === true;
          const features = text(b.settings.features).split('\n').map(l => l.trim()).filter(Boolean).slice(0, 14);
          return applyBlockStyle((
            <div key={b._id ?? i} className="sv-lift relative flex flex-col gap-5 p-8" style={{ ...cardStyle(colors), borderColor: hot ? colors.accent : colors.border, borderWidth: hot ? 2 : 1, boxShadow: hot ? `0 12px 32px color-mix(in srgb, ${colors.accent} 18%, transparent)` : undefined }}>
              {hot && text(b.settings.badge) && <span className="absolute -top-3 start-6 px-3 py-1 text-xs font-semibold" style={{ background: colors.accent, color: t.colors.accentInk, borderRadius: '9999px' }}>{text(b.settings.badge)}</span>}
              <div>
                <h3 className="m-0 text-base font-semibold" style={{ fontFamily: t.fonts.display }}>{text(b.settings.name)}</h3>
                {text(b.settings.text) && <p className="m-0 mt-1 text-sm" style={{ color: colors.inkMuted }}>{text(b.settings.text)}</p>}
              </div>
              <p className="m-0 flex items-baseline gap-1"><b dir="ltr" className="text-[clamp(30px,3.4vw,40px)] font-semibold leading-none" style={{ fontFamily: t.fonts.display }}>{text(b.settings.price)}</b>{text(b.settings.period) && <span className="text-sm" style={{ color: colors.inkMuted }}>{text(b.settings.period)}</span>}</p>
              {features.length > 0 && (
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
                  {features.map((f, fi) => <li key={fi} className="flex items-start gap-2"><BadgeCheck size={17} aria-hidden className="mt-0.5 shrink-0" style={{ color: colors.accent }} /><span>{f}</span></li>)}
                </ul>
              )}
              {text(b.settings.buttonLabel) && b.settings.link && <div className="mt-auto pt-2"><DealButton label={text(b.settings.buttonLabel)} link={b.settings.link} /></div>}
            </div>
          ), b.settings.style);
        })}
      </div>
      {text(section.settings.note) && <p className="m-0 mt-5 text-xs" style={{ color: colors.inkMuted }}>{text(section.settings.note)}</p>}
    </SvcSectionShell>
  );
});

// ── Portfolio / case studies: photo cards with a category filter ──────────────────────────────────────────────
function Portfolio({ heading, intro, blocks, colors, cols }: { heading: string; intro: string; blocks: Block[]; colors: BaseColors; cols: number }) {
  const [cat, setCat] = useState('');
  const items = blocksOf(blocks).filter(b => text(b.settings.title) || text(b.settings.imageUrl));
  if (items.length === 0) return null;
  const cats = Array.from(new Set(items.map(b => text(b.settings.category).trim()).filter(Boolean)));
  const shown = cat ? items.filter(b => text(b.settings.category).trim() === cat) : items;
  const chip = (on: boolean): React.CSSProperties => ({ background: on ? colors.accent : 'transparent', color: on ? t.colors.accentInk : colors.ink, border: `1px solid ${on ? colors.accent : colors.border}`, borderRadius: '9999px', cursor: 'pointer', fontFamily: t.fonts.body });
  return (
    <SvcSectionShell colors={colors} heading={heading}>
      {intro && <p className="m-0 mb-6 max-w-[640px] text-base leading-relaxed" style={{ color: colors.inkMuted }}>{intro}</p>}
      {cats.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter">
          <button type="button" aria-pressed={cat === ''} onClick={() => setCat('')} className="min-h-[40px] px-4 text-sm font-medium" style={chip(cat === '')}>All</button>
          {cats.map(c => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className="min-h-[40px] px-4 text-sm font-medium" style={chip(cat === c)}>{c}</button>)}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:[grid-template-columns:repeat(var(--sv-cols),minmax(0,1fr))]" style={{ ['--sv-cols' as string]: cols }}>
        {shown.map((b, i) => applyBlockStyle((
          <BlockLink key={b._id ?? i} block={b} className="group block overflow-hidden no-underline" style={{ ...cardStyle(colors), color: colors.ink }}>
            <div className="aspect-[4/3] w-full overflow-hidden" style={{ background: colors.bgAlt }}>
              {text(b.settings.imageUrl) && <img src={text(b.settings.imageUrl)} alt={text(b.settings.title)} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />}
            </div>
            <div className="p-5">
              {text(b.settings.category) && <p className="m-0 mb-1 text-xs font-semibold uppercase" style={{ color: colors.accent, letterSpacing: '.08em' }}>{text(b.settings.category)}</p>}
              <h3 className="m-0 text-base font-semibold leading-snug" style={{ fontFamily: t.fonts.display }}>{text(b.settings.title)}</h3>
              {text(b.settings.text) && <p className="m-0 mt-2 text-sm leading-relaxed" style={{ color: colors.inkMuted }}>{text(b.settings.text)}</p>}
            </div>
          </BlockLink>
        ), b.settings.style))}
      </div>
    </SvcSectionShell>
  );
}
svcCustom.set('svc.portfolio', (section, blocks, colors) => <Portfolio heading={text(section.settings.heading)} intro={text(section.settings.intro)} blocks={blocks} colors={colors} cols={num(section.settings.columns, 2, 4, 3)} />);

// ── Areas served: chips, one per line ───────────────────────────────────────────────────────────────────────
svcCustom.set('svc.areas', (section, _blocks, colors) => {
  const s = section.settings;
  const areas = text(s.areas).split('\n').map(l => l.trim()).filter(Boolean).slice(0, 80);
  if (areas.length === 0) return null;
  return (
    <SvcSectionShell colors={colors} heading={text(s.heading)}>
      <Intro s={s} colors={colors} />
      <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
        {areas.map((a, i) => <li key={i} className="px-4 py-2 text-sm font-medium" style={{ background: colors.bgAlt, border: `1px solid ${colors.border}`, borderRadius: '9999px', color: colors.ink }}><bdi>{a}</bdi></li>)}
      </ul>
      {text(s.note) && <p className="m-0 mt-5 text-sm" style={{ color: colors.inkMuted }}>{text(s.note)}</p>}
    </SvcSectionShell>
  );
});

// ── Call-to-action band: one headline, one or two buttons ─────────────────────────────────────────────────────
svcCustom.set('svc.cta_band', (section, _blocks, colors) => {
  const s = section.settings;
  if (!text(s.heading)) return null;
  const tone = text(s.tone) === 'dark' ? 'dark' : text(s.tone) === 'light' ? 'light' : 'accent';
  const bg = tone === 'dark' ? t.colors.dark : tone === 'light' ? colors.bgAlt : colors.accent;
  const fg = tone === 'light' ? colors.ink : tone === 'dark' ? t.colors.darkInk : t.colors.accentInk;
  return (
    <section style={{ background: bg, color: fg, fontFamily: t.fonts.body }}>
      <div className="mx-auto flex flex-col items-center gap-4 text-center" style={{ maxWidth: t.layout.maxWidth, padding: `clamp(40px,6vw,76px) ${t.layout.containerPadX}` }}>
        <h2 className="m-0 max-w-[760px] text-[clamp(26px,3.6vw,42px)] font-semibold leading-tight" style={{ fontFamily: t.fonts.display }}><EditableText value={text(s.heading)} settingKey="heading" /></h2>
        {text(s.text) && <p className="m-0 max-w-[560px] text-base leading-relaxed opacity-85">{text(s.text)}</p>}
        <div className="mt-3 flex flex-wrap justify-center gap-3">
          {text(s.buttonLabel) && s.buttonLink && <DealButton label={text(s.buttonLabel)} link={s.buttonLink} />}
          {text(s.secondLabel) && s.secondLink && <DealButton label={text(s.secondLabel)} link={s.secondLink} />}
        </div>
      </div>
    </section>
  );
});

// ── Before / after: drag the handle (a range input, so the keyboard works too) ───────────────────────────────
function BeforeAfter({ before, after, beforeLabel, afterLabel, colors }: { before: string; after: string; beforeLabel: string; afterLabel: string; colors: BaseColors }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="relative aspect-[4/3] w-full select-none overflow-hidden" style={{ background: colors.bgAlt, borderRadius: t.imageRadiusPx }}>
      <img src={after} alt={afterLabel} loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={before} alt={beforeLabel} loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover" />
      </div>
      <span dir="ltr" className="absolute start-3 top-3 px-2.5 py-1 text-xs font-semibold" style={{ background: 'rgba(0,0,0,.6)', color: '#fff', borderRadius: '9999px' }}>{beforeLabel}</span>
      <span dir="ltr" className="absolute end-3 top-3 px-2.5 py-1 text-xs font-semibold" style={{ background: 'rgba(0,0,0,.6)', color: '#fff', borderRadius: '9999px' }}>{afterLabel}</span>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5" style={{ left: `${pos}%`, background: '#fff', boxShadow: '0 0 0 1px rgba(0,0,0,.2)' }}>
        <span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center text-xs font-bold" style={{ background: '#fff', color: '#111', borderRadius: '9999px', boxShadow: '0 2px 8px rgba(0,0,0,.3)' }}>⇆</span>
      </span>
      <input type="range" min={0} max={100} value={pos} onChange={e => setPos(Number(e.target.value))} aria-label={`${beforeLabel} / ${afterLabel}`} dir="ltr" className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
    </div>
  );
}
svcCustom.set('svc.before_after', (section, blocks, colors) => {
  const pairs = blocksOf(blocks).filter(b => text(b.settings.beforeUrl) && text(b.settings.afterUrl));
  if (pairs.length === 0) return null;
  const node = (b: Block, i: number): ReactNode => applyBlockStyle((
    <figure key={b._id ?? i} className="m-0">
      <BeforeAfter before={text(b.settings.beforeUrl)} after={text(b.settings.afterUrl)} beforeLabel={text(b.settings.beforeLabel) || 'Before'} afterLabel={text(b.settings.afterLabel) || 'After'} colors={colors} />
      {text(b.settings.caption) && <figcaption className="mt-3 text-sm" style={{ color: colors.inkMuted }}>{text(b.settings.caption)}</figcaption>}
    </figure>
  ), b.settings.style);
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <Intro s={section.settings} colors={colors} />
      <div className={`grid gap-6 ${pairs.length > 1 ? 'md:grid-cols-2' : 'mx-auto max-w-[760px]'}`}>{pairs.map(node)}</div>
    </SvcSectionShell>
  );
});
