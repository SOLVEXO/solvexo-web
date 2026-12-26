import { Copy, Eye, EyeOff, Trash2 } from 'lucide-react';
import { BlockStylePanel } from '../builder/BlockStylePanel';
import { BLOCK_INFO, type CampaignBlock, type FloatSpec, type Props } from '@/features/storefront/campaigns/campaignTypes';
import { AreaF, BoolF, ColorF, IconF, IllustrationF, LinkF, MediaF, NumF, SelectF, TextF, Section } from './popupFields';

type FieldDef =
  | { k: string; l: string; t: 'text' | 'area' | 'link' | 'color' | 'icon' | 'iconNone' | 'illustration' | 'image' | 'video' | 'bool'; help?: string; def?: boolean; max?: number }
  | { k: string; l: string; t: 'num'; min: number; max: number; step?: number; help?: string }
  | { k: string; l: string; t: 'select'; o: readonly (readonly [string, string])[]; help?: string };

const ALIGN = [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] as const;
const FONT = [['theme', 'Theme font'], ['serif', 'Serif'], ['mono', 'Monospace'], ['rounded', 'Rounded']] as const;
const RATIO = [['auto', 'Natural'], ['1:1', 'Square'], ['4:3', '4:3'], ['16:9', '16:9'], ['3:4', 'Tall 3:4'], ['2:3', 'Tall 2:3'], ['21:9', 'Wide']] as const;

const TEXT_FIELDS: FieldDef[] = [
  { k: 'size', l: 'Size (px)', t: 'num', min: 8, max: 160 }, { k: 'weight', l: 'Weight', t: 'num', min: 100, max: 900, step: 100 },
  { k: 'color', l: 'Colour', t: 'color' }, { k: 'align', l: 'Align', t: 'select', o: ALIGN },
  { k: 'font', l: 'Font', t: 'select', o: FONT }, { k: 'lineHeight', l: 'Line height', t: 'num', min: 0.8, max: 3, step: 0.1 },
  { k: 'uppercase', l: 'UPPERCASE', t: 'bool' }, { k: 'italic', l: 'Italic', t: 'bool' },
];

const FIELDS: Record<CampaignBlock['type'], FieldDef[]> = {
  heading: [{ k: 'text', l: 'Text', t: 'area' }, { k: 'level', l: 'Heading level (for screen readers)', t: 'select', o: [['h2', 'H2'], ['h3', 'H3'], ['h4', 'H4']] }, ...TEXT_FIELDS],
  text: [{ k: 'text', l: 'Text', t: 'area' }, ...TEXT_FIELDS],
  button: [
    { k: 'label', l: 'Button text', t: 'text' }, { k: 'action', l: 'When clicked', t: 'select', o: [['link', 'Open a link'], ['close', 'Close the popup'], ['copy', 'Copy a code'], ['dismiss', 'Close and do not show again']] },
    { k: 'href', l: 'Link', t: 'link' }, { k: 'newTab', l: 'Open in a new tab', t: 'bool' }, { k: 'copyText', l: 'Code to copy', t: 'text' },
    { k: 'variant', l: 'Look', t: 'select', o: [['solid', 'Solid'], ['outline', 'Outline'], ['ghost', 'Ghost'], ['link', 'Link']] }, { k: 'size', l: 'Size', t: 'select', o: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
    { k: 'bg', l: 'Background', t: 'color' }, { k: 'color', l: 'Text colour', t: 'color' }, { k: 'borderColor', l: 'Border colour', t: 'color' }, { k: 'radius', l: 'Corner radius', t: 'num', min: 0, max: 999 },
    { k: 'icon', l: 'Icon', t: 'iconNone' }, { k: 'iconAfter', l: 'Icon after the text', t: 'bool' }, { k: 'full', l: 'Full width', t: 'bool' }, { k: 'align', l: 'Align', t: 'select', o: ALIGN },
  ],
  image: [
    { k: 'src', l: 'Image', t: 'image' }, { k: 'alt', l: 'Description (for accessibility)', t: 'text' }, { k: 'fit', l: 'Fit', t: 'select', o: [['cover', 'Fill'], ['contain', 'Show all']] },
    { k: 'ratio', l: 'Shape of the frame', t: 'select', o: RATIO }, { k: 'shape', l: 'Mask', t: 'select', o: [['none', 'None'], ['circle', 'Circle'], ['arch', 'Arch'], ['blob', 'Blob']] }, { k: 'radius', l: 'Corner radius', t: 'num', min: 0, max: 999 },
    { k: 'width', l: 'Width (px)', t: 'num', min: 10, max: 1600 }, { k: 'align', l: 'Align', t: 'select', o: ALIGN }, { k: 'href', l: 'Link when clicked', t: 'link' },
  ],
  video: [
    { k: 'src', l: 'Video link', t: 'video', help: 'YouTube, Vimeo, or an mp4 / webm file' }, { k: 'poster', l: 'Cover picture (mp4 only)', t: 'image' }, { k: 'ratio', l: 'Shape of the frame', t: 'select', o: RATIO },
    { k: 'fit', l: 'Video fit (mp4 only)', t: 'select', o: [['cover', 'Fill the frame'], ['contain', 'Show whole video']] }, { k: 'width', l: 'Width (px)', t: 'num', min: 10, max: 1600 }, { k: 'align', l: 'Align', t: 'select', o: ALIGN },
    { k: 'autoplay', l: 'Play automatically (muted)', t: 'bool' }, { k: 'loop', l: 'Loop', t: 'bool' }, { k: 'muted', l: 'Muted', t: 'bool', def: true }, { k: 'controls', l: 'Show controls', t: 'bool', def: true }, { k: 'radius', l: 'Corner radius', t: 'num', min: 0, max: 999 },
    { k: 'start', l: 'Start at (seconds)', t: 'num', min: 0, max: 86400, help: 'Empty or 0 = from the beginning. 90 = 1:30.' }, { k: 'end', l: 'Stop at (seconds)', t: 'num', min: 0, max: 86400, help: 'Empty or 0 = till the end. YouTube: start and stop work; Vimeo: only start.' },
  ],
  icon: [{ k: 'name', l: 'Icon', t: 'icon' }, { k: 'size', l: 'Size (px)', t: 'num', min: 10, max: 240 }, { k: 'color', l: 'Colour', t: 'color' }, { k: 'bgShape', l: 'Background shape', t: 'select', o: [['none', 'None'], ['circle', 'Circle'], ['rounded', 'Rounded square'], ['square', 'Square']] }, { k: 'bg', l: 'Background colour', t: 'color' }, { k: 'align', l: 'Align', t: 'select', o: ALIGN }],
  illustration: [{ k: 'name', l: 'Artwork', t: 'illustration' }, { k: 'size', l: 'Size (px)', t: 'num', min: 40, max: 900 }, { k: 'color', l: 'Main colour', t: 'color' }, { k: 'color2', l: 'Second colour', t: 'color' }, { k: 'align', l: 'Align', t: 'select', o: ALIGN }],
  badge: [{ k: 'text', l: 'Text', t: 'text' }, { k: 'icon', l: 'Icon', t: 'iconNone' }, { k: 'bg', l: 'Background', t: 'color' }, { k: 'color', l: 'Text colour', t: 'color' }, { k: 'borderColor', l: 'Border colour', t: 'color' }, { k: 'size', l: 'Size (px)', t: 'num', min: 8, max: 60 }, { k: 'radius', l: 'Corner radius', t: 'num', min: 0, max: 999 }, { k: 'uppercase', l: 'UPPERCASE', t: 'bool', def: true }, { k: 'align', l: 'Align', t: 'select', o: ALIGN }],
  countdown: [
    { k: 'mode', l: 'Counts down to', t: 'select', o: [['date', 'A fixed date'], ['evergreen', 'A fresh timer for each visitor']] }, { k: 'endAt', l: 'End date (fixed date)', t: 'text', help: 'Like 2026-12-31T23:59' },
    { k: 'minutes', l: 'Minutes per visitor', t: 'num', min: 1, max: 525600 }, { k: 'look', l: 'Look', t: 'select', o: [['boxes', 'Boxes'], ['plain', 'Plain'], ['pill', 'Pill']] },
    { k: 'bg', l: 'Background', t: 'color' }, { k: 'color', l: 'Text colour', t: 'color' }, { k: 'size', l: 'Size (px)', t: 'num', min: 10, max: 120 }, { k: 'showLabels', l: 'Show Days / Hrs / Min labels', t: 'bool', def: true },
    { k: 'expiredText', l: 'Text when finished', t: 'text' }, { k: 'hideWhenDone', l: 'Hide when finished', t: 'bool' }, { k: 'align', l: 'Align', t: 'select', o: ALIGN },
  ],
  coupon: [{ k: 'code', l: 'Code', t: 'text' }, { k: 'label', l: 'Small label', t: 'text' }, { k: 'bg', l: 'Background', t: 'color' }, { k: 'color', l: 'Text colour', t: 'color' }, { k: 'borderColor', l: 'Border / button colour', t: 'color' }, { k: 'dashed', l: 'Dashed border', t: 'bool', def: true }, { k: 'copyLabel', l: 'Copy button text', t: 'text' }, { k: 'size', l: 'Code size (px)', t: 'num', min: 10, max: 80 }, { k: 'align', l: 'Align', t: 'select', o: ALIGN }],
  email_form: [{ k: 'placeholder', l: 'Field hint', t: 'text' }, { k: 'buttonLabel', l: 'Button text', t: 'text' }, { k: 'successText', l: 'Thank-you message', t: 'text' }, { k: 'successCode', l: 'Discount code to show after signing up', t: 'text' }, { k: 'consentText', l: 'Small print', t: 'text' }, { k: 'layout', l: 'Layout', t: 'select', o: [['inline', 'Side by side'], ['stack', 'Stacked']] }, { k: 'bg', l: 'Button colour', t: 'color' }, { k: 'color', l: 'Button text colour', t: 'color' }, { k: 'radius', l: 'Corner radius', t: 'num', min: 0, max: 999 }],
  float_card: [{ k: 'icon', l: 'Icon', t: 'iconNone' }, { k: 'title', l: 'Title', t: 'text' }, { k: 'subtitle', l: 'Second line', t: 'text' }, { k: 'bg', l: 'Card colour', t: 'color' }, { k: 'color', l: 'Text colour', t: 'color' }, { k: 'iconBg', l: 'Icon background', t: 'color' }, { k: 'iconColor', l: 'Icon colour', t: 'color' }, { k: 'radius', l: 'Corner radius', t: 'num', min: 0, max: 99 }, { k: 'shadow', l: 'Shadow', t: 'bool', def: true }, { k: 'href', l: 'Link', t: 'link' }],
  shape: [{ k: 'shape', l: 'Shape', t: 'select', o: ['circle', 'blob', 'arch', 'ring', 'dots', 'stripes', 'wave', 'square', 'triangle', 'star', 'diamond', 'cross'].map(s => [s, s] as const) }, { k: 'color', l: 'Colour', t: 'color' }, { k: 'color2', l: 'Second colour (stripes)', t: 'color' }, { k: 'size', l: 'Size (px)', t: 'num', min: 10, max: 1600 }, { k: 'opacity', l: 'Opacity %', t: 'num', min: 0, max: 100 }, { k: 'rotate', l: 'Rotate (deg)', t: 'num', min: -360, max: 360 }, { k: 'blur', l: 'Blur (px)', t: 'num', min: 0, max: 80 }],
  divider: [{ k: 'look', l: 'Look', t: 'select', o: [['line', 'Line'], ['dashed', 'Dashed'], ['dots', 'Dots'], ['ornament', 'Ornament']] }, { k: 'color', l: 'Colour', t: 'color' }, { k: 'thickness', l: 'Thickness', t: 'num', min: 1, max: 20 }, { k: 'width', l: 'Width %', t: 'num', min: 5, max: 100 }, { k: 'align', l: 'Align', t: 'select', o: ALIGN }],
  spacer: [{ k: 'height', l: 'Height (px)', t: 'num', min: 0, max: 400 }],
};

export function blockSummary(b: CampaignBlock): string {
  const p = b.props ?? {};
  const t = (p.text ?? p.label ?? p.title ?? p.code ?? p.name ?? p.shape ?? '') as string;
  return typeof t === 'string' && t ? t.replace(/\s+/g, ' ').slice(0, 34) : BLOCK_INFO[b.type].label;
}

function renderField(f: FieldDef, props: Props, set: (k: string, v: unknown) => void, storeId: string) {
  const v = props[f.k];
  const on = (x: unknown) => set(f.k, x);
  switch (f.t) {
    case 'text': return <TextF key={f.k} label={f.l} value={v} onChange={on} wide help={'help' in f ? f.help : undefined} />;
    case 'area': return <AreaF key={f.k} label={f.l} value={v} onChange={on} />;
    case 'link': return <LinkF key={f.k} label={f.l} value={v} onChange={on} />;
    case 'color': return <ColorF key={f.k} label={f.l} value={v} onChange={on} />;
    case 'icon': return <IconF key={f.k} label={f.l} value={v} onChange={on} />;
    case 'iconNone': return <IconF key={f.k} label={f.l} value={v} onChange={x => on(x === '' ? undefined : x)} allowNone />;
    case 'illustration': return <IllustrationF key={f.k} label={f.l} value={v} onChange={on} />;
    case 'image': return <MediaF key={f.k} label={f.l} value={v} onChange={on} storeId={storeId} />;
    case 'video': return <MediaF key={f.k} label={f.l} value={v} onChange={on} storeId={storeId} kind="video" />;
    case 'bool': return <BoolF key={f.k} label={f.l} value={v} onChange={on} def={f.def} />;
    case 'num': return <NumF key={f.k} label={f.l} value={v} onChange={on} min={f.min} max={f.max} step={f.step} help={f.help} />;
    case 'select': return <SelectF key={f.k} label={f.l} value={v} onChange={on} options={f.o} help={f.help} />;
  }
}

const MOTIONS = [['none', 'None'], ['float', 'Float up and down'], ['pulse', 'Pulse'], ['sway', 'Sway'], ['bounce', 'Bounce'], ['spin', 'Slow spin']] as const;

export function BlockInspector({ block, columns, storeId, onChange, onDelete, onDuplicate }: {
  block: CampaignBlock; columns: number; storeId: string; onChange: (patch: Partial<CampaignBlock>) => void; onDelete: () => void; onDuplicate: () => void;
}) {
  const props = block.props ?? {};
  const setProp = (k: string, v: unknown) => {
    const next = { ...props };
    if (v === undefined || v === '') delete next[k]; else next[k] = v;
    onChange({ props: next });
  };
  const f: FloatSpec | null = block.float ?? null;
  const setFloat = (patch: Partial<FloatSpec> | null) => onChange({ float: patch === null ? null : { x: 50, y: 50, w: null, rotate: 0, z: 6, anim: 'none', mobile: 'show', ...(f ?? {}), ...patch } });
  return (
    <div className="rounded-xl border border-brand-orange/40 bg-white p-3" data-testid="block-inspector">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="m-0 text-[12.5px] font-semibold text-charcoal">{BLOCK_INFO[block.type].label}</p>
        <div className="flex items-center gap-0.5">
          <button type="button" title={block.hidden ? 'Show' : 'Hide'} aria-label={block.hidden ? 'Show this element' : 'Hide this element'} onClick={() => onChange({ hidden: !block.hidden })} className="grid h-7 w-7 place-items-center rounded-md text-slate hover:bg-cream">{block.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
          <button type="button" title="Duplicate" aria-label="Duplicate this element" onClick={onDuplicate} className="grid h-7 w-7 place-items-center rounded-md text-slate hover:bg-cream"><Copy size={14} /></button>
          <button type="button" title="Delete" aria-label="Delete this element" onClick={onDelete} className="grid h-7 w-7 place-items-center rounded-md text-error hover:bg-error-bg"><Trash2 size={14} /></button>
        </div>
      </div>
      <Section title="Content">{FIELDS[block.type].map(fd => renderField(fd, props, setProp, storeId))}</Section>
      <Section title="Placement" defaultOpen={!!f}>
        <BoolF label="Float freely (drag it in the preview)" value={!!f} onChange={on => setFloat(on ? {} : null)} help="Cards, pictures and decorations can sit anywhere, even over the edge." />
        {!f && columns > 1 && <SelectF label="Column" value={String(block.column ?? 1)} onChange={v => onChange({ column: Number(v ?? 1) })} options={Array.from({ length: columns }, (_, i) => [String(i + 1), `Column ${i + 1}`] as const)} def="Column 1" />}
        {f && (<>
          <NumF label="Across (%)" value={f.x} onChange={v => setFloat({ x: v ?? 50 })} min={-50} max={150} step={0.5} />
          <NumF label="Down (%)" value={f.y} onChange={v => setFloat({ y: v ?? 50 })} min={-50} max={150} step={0.5} />
          <NumF label="Width (px)" value={f.w} onChange={v => setFloat({ w: v ?? null })} min={10} max={1600} />
          <NumF label="Tilt (deg)" value={f.rotate} onChange={v => setFloat({ rotate: v ?? 0 })} min={-360} max={360} placeholder="0" />
          <NumF label="Layer (1-3 behind, 4+ in front)" value={f.z} onChange={v => setFloat({ z: v ?? 6 })} min={1} max={50} placeholder="6" />
          <SelectF label="Motion" value={f.anim} onChange={v => setFloat({ anim: (v ?? 'none') as FloatSpec['anim'] })} options={MOTIONS} def="None" />
          <BoolF label="Hide on phones" value={f.mobile === 'hide'} onChange={on => setFloat({ mobile: on ? 'hide' : 'show' })} />
        </>)}
      </Section>
      {block.type !== 'spacer' && <BlockStylePanel settings={{ style: block.style }} onChange={next => onChange({ style: (next.style as Props | undefined) ?? undefined })} />}
    </div>
  );
}
