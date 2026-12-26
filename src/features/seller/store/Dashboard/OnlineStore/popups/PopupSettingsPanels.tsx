import { KIND_INFO, PATTERN_NAMES, type CampaignDesign, type CampaignKind, type CampaignRules, type Props } from '@/features/storefront/campaigns/campaignTypes';
import { useEffect, useState } from 'react';
import { apiListSegments, type CustomerSegment } from '@/api/services/customerSegments';
import { Field, BoolF, ColorF, MediaF, NumF, SelectF, TextF, Section, inp } from './popupFields';

const set = <T extends Record<string, unknown>>(obj: T | undefined, key: string, v: unknown): Record<string, unknown> => {
  const next: Record<string, unknown> = { ...(obj ?? {}) };
  if (v === undefined || v === '') delete next[key]; else next[key] = v;
  return next;
};

const RATIOS: Record<number, [string, number[]][]> = {
  1: [],
  2: [['Equal', [1, 1]], ['Picture 5 : text 6', [5, 6]], ['Wide left', [3, 2]], ['Wide right', [2, 3]], ['Narrow left', [1, 2]], ['Narrow right', [2, 1]]],
  3: [['Equal', [1, 1, 1]], ['Wide first', [2, 1, 1]], ['Wide middle', [1, 2, 1]], ['Wide last', [1, 1, 2]]],
  4: [['Equal', [1, 1, 1, 1]]],
};

export function DesignPanel({ design, kind, storeId, onChange }: { design: CampaignDesign; kind: CampaignKind; storeId: string; onChange: (next: CampaignDesign) => void }) {
  const patch = (p: Partial<CampaignDesign>) => onChange({ ...design, ...p });
  const key = <K extends keyof CampaignDesign>(k: K) => (v: unknown) => { const next = { ...design } as Record<string, unknown>; if (v === undefined || v === '') delete next[k as string]; else next[k as string] = v; onChange(next as unknown as CampaignDesign); };
  const slot = KIND_INFO[kind].slot;
  const isBar = kind === 'top_bar' || kind === 'sticky_bar' || kind === 'notice_banner';
  const blocking = slot === 'overlay';
  const cols = design.columns ?? 1;
  const bg = design.background ?? {};
  const setBg = (k: string, v: unknown) => patch({ background: set(bg, k, v) });
  const ratioKey = (design.columnWidths ?? []).join('-');
  const ratioOpts = RATIOS[cols] ?? [];

  return (
    <div className="flex flex-col">
      <Section title="Layout">
        <SelectF label="Columns" value={String(cols)} def="1" onChange={v => {
          const n = Number(v ?? 1);
          // keep every element inside the new column count
          const blocks = (design.blocks ?? []).map(b => (b.column && b.column > n ? { ...b, column: n } : b));
          patch({ columns: n, columnWidths: undefined, blocks });
        }} options={[['1', '1 column'], ['2', '2 columns'], ['3', '3 columns'], ['4', '4 columns']]} />
        {ratioOpts.length > 0 && <SelectF label="Column widths" value={ratioKey} def="Equal" onChange={v => patch({ columnWidths: v ? v.split('-').map(Number) : undefined })} options={ratioOpts.map(([l, w]) => [w.join('-'), l] as const)} />}
        <NumF label="Space between (px)" value={design.gap} onChange={key('gap')} min={0} max={160} placeholder="20" />
        <SelectF label="Vertical align" value={design.valign} onChange={key('valign')} options={[['start', 'Top'], ['center', 'Middle'], ['end', 'Bottom'], ['stretch', 'Stretch']]} />
        <BoolF label="Stack columns on phones" value={design.stackOnPhone} onChange={v => patch({ stackOnPhone: v })} def />
      </Section>

      <Section title="Size & shape">
        <SelectF label="Width" value={design.width} onChange={key('width')} options={[['auto', 'Fit content'], ['xs', 'Extra small'], ['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large'], ['xl', 'Extra large'], ['full', 'Full width']]} />
        <NumF label="Max width (px)" value={design.maxWidth} onChange={key('maxWidth')} min={200} max={2000} />
        <NumF label="Min height (px)" value={design.minHeight} onChange={key('minHeight')} min={0} max={1400} />
        <SelectF label="Shape" value={design.shape} onChange={key('shape')} options={[['rounded', 'Rounded'], ['square', 'Square'], ['arch', 'Arch'], ['pill', 'Pill'], ['blob', 'Blob'], ['ticket', 'Ticket (notched sides)']]} />
        <NumF label="Corner radius (px)" value={design.radius} onChange={key('radius')} min={0} max={200} />
        <NumF label="Space left & right (px)" value={design.paddingX} onChange={key('paddingX')} min={0} max={240} />
        <NumF label="Space top & bottom (px)" value={design.paddingY} onChange={key('paddingY')} min={0} max={240} />
      </Section>

      {(blocking || slot === 'corner') && kind !== 'fullscreen' && (
        <Section title="Position">
          {kind === 'side_drawer'
            ? <SelectF label="Side" value={design.position} onChange={key('position')} options={[['left', 'Left'], ['right', 'Right']]} def="Right" />
            : <SelectF label="Where on the screen" value={design.position} onChange={key('position')} options={[['center', 'Centre'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right'], ['top-left', 'Top left'], ['top-right', 'Top right'], ['bottom-left', 'Bottom left'], ['bottom-right', 'Bottom right']]} />}
          <NumF label="Distance from edge: sideways" value={design.offsetX} onChange={key('offsetX')} min={0} max={240} placeholder="20" />
          <NumF label="Distance from edge: up/down" value={design.offsetY} onChange={key('offsetY')} min={0} max={240} placeholder="20" />
        </Section>
      )}

      <Section title="Background">
        <SelectF label="Type" value={bg.type} onChange={v => setBg('type', v)} def="Theme background" options={[['none', 'Transparent'], ['color', 'Colour'], ['gradient', 'Gradient'], ['image', 'Picture'], ['video', 'Video'], ['pattern', 'Pattern']]} />
        {(bg.type === 'color' || bg.type === 'gradient' || bg.type === 'pattern' || !bg.type) && <ColorF label={bg.type === 'gradient' ? 'From colour' : 'Colour'} value={bg.color} onChange={v => setBg('color', v)} />}
        {bg.type === 'gradient' && (<><ColorF label="To colour" value={bg.color2} onChange={v => setBg('color2', v)} /><NumF label="Angle (deg)" value={bg.angle} onChange={v => setBg('angle', v)} min={0} max={360} placeholder="135" /></>)}
        {bg.type === 'pattern' && (<>
          <SelectF label="Pattern" value={bg.pattern} onChange={v => setBg('pattern', v)} options={PATTERN_NAMES.map(p => [p, p] as const)} />
          <ColorF label="Pattern colour" value={bg.patternColor} onChange={v => setBg('patternColor', v)} />
          <NumF label="Pattern strength %" value={bg.patternOpacity} onChange={v => setBg('patternOpacity', v)} min={0} max={100} placeholder="18" />
          <NumF label="Pattern size (px)" value={bg.patternSize} onChange={v => setBg('patternSize', v)} min={8} max={200} placeholder="28" />
        </>)}
        {bg.type === 'image' && (<>
          <MediaF label="Background picture" value={bg.image} onChange={v => setBg('image', v)} storeId={storeId} />
          <SelectF label="Fit" value={bg.imageFit} onChange={v => setBg('imageFit', v)} options={[['cover', 'Fill'], ['contain', 'Show all']]} />
          <SelectF label="Focus" value={bg.imagePos} onChange={v => setBg('imagePos', v)} options={[['center', 'Centre'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']]} />
        </>)}
        {bg.type === 'video' && <MediaF label="Background video (mp4 / webm)" value={bg.video} onChange={v => setBg('video', v)} storeId={storeId} kind="video" />}
        {(bg.type === 'image' || bg.type === 'video') && (<><ColorF label="Dark veil colour" value={bg.overlayColor} onChange={v => setBg('overlayColor', v)} /><NumF label="Veil strength %" value={bg.overlayOpacity} onChange={v => setBg('overlayOpacity', v)} min={0} max={100} placeholder="0" help="Makes text easier to read over a picture." /></>)}
      </Section>

      <Section title="Text, border & shadow" defaultOpen={false}>
        <ColorF label="Text colour" value={design.textColor} onChange={key('textColor')} help="Automatic when empty (dark on light, white on dark)." />
        <SelectF label="Font" value={design.font} onChange={key('font')} options={[['theme', 'Theme font'], ['serif', 'Serif'], ['mono', 'Monospace'], ['rounded', 'Rounded']]} />
        <NumF label="Text scale" value={design.fontScale} onChange={key('fontScale')} min={0.5} max={2.5} step={0.05} placeholder="1" help="Makes every text in this design bigger or smaller." />
        <SelectF label="Shadow" value={design.shadow} onChange={key('shadow')} options={[['none', 'None'], ['soft', 'Soft'], ['medium', 'Medium'], ['strong', 'Strong'], ['glow', 'Glow']]} />
        <NumF label="Border width (px)" value={design.border?.width} onChange={v => patch({ border: set(design.border, 'width', v) })} min={0} max={24} placeholder="0" />
        <ColorF label="Border colour" value={design.border?.color} onChange={v => patch({ border: set(design.border, 'color', v) })} />
        <SelectF label="Border style" value={design.border?.style} onChange={v => patch({ border: set(design.border, 'style', v) })} options={[['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted'], ['double', 'Double']]} />
      </Section>

      {blocking && (
        <Section title="Backdrop" defaultOpen={false}>
          <BoolF label="Dim the page behind" value={design.overlay?.on} onChange={v => patch({ overlay: set(design.overlay, 'on', v) })} def />
          <ColorF label="Backdrop colour" value={design.overlay?.color} onChange={v => patch({ overlay: set(design.overlay, 'color', v) })} />
          <NumF label="Backdrop strength %" value={design.overlay?.opacity} onChange={v => patch({ overlay: set(design.overlay, 'opacity', v) })} min={0} max={100} placeholder="55" />
          <NumF label="Blur the page (px)" value={design.overlay?.blur} onChange={v => patch({ overlay: set(design.overlay, 'blur', v) })} min={0} max={30} placeholder="0" />
          {kind !== 'age_gate' && <BoolF label="Close when the backdrop is clicked" value={design.overlay?.closeOnClick} onChange={v => patch({ overlay: set(design.overlay, 'closeOnClick', v) })} def />}
        </Section>
      )}

      <Section title="Close button" defaultOpen={false}>
        <BoolF label="Show the close button" value={design.closeButton?.show} onChange={v => patch({ closeButton: set(design.closeButton, 'show', v) })} def={kind !== 'age_gate' && kind !== 'floating_button'} />
        <SelectF label="Look" value={design.closeButton?.look} onChange={v => patch({ closeButton: set(design.closeButton, 'look', v) })} options={[['circle', 'Circle'], ['pill', 'Pill'], ['plain', 'Plain X']]} def="Circle" />
        <SelectF label="Position" value={design.closeButton?.position} onChange={v => patch({ closeButton: set(design.closeButton, 'position', v) })} options={[['inside-right', 'Inside, right'], ['inside-left', 'Inside, left'], ['outside', 'Outside corner']]} def="Inside, right" />
        <ColorF label="Icon colour" value={design.closeButton?.color} onChange={v => patch({ closeButton: set(design.closeButton, 'color', v) })} />
        <ColorF label="Button colour" value={design.closeButton?.bg} onChange={v => patch({ closeButton: set(design.closeButton, 'bg', v) })} />
      </Section>

      <Section title="Motion" defaultOpen={false}>
        <SelectF label="Appears with" value={design.animationIn} onChange={key('animationIn')} def="Automatic" options={[['none', 'No animation'], ['fade', 'Fade'], ['slide-up', 'Slide up'], ['slide-down', 'Slide down'], ['slide-left', 'Slide from left'], ['slide-right', 'Slide from right'], ['zoom', 'Zoom'], ['bounce', 'Bounce'], ['flip', 'Flip']]} />
        <SelectF label="Leaves with" value={design.animationOut} onChange={key('animationOut')} def="Fade" options={[['fade', 'Fade'], ['slide-up', 'Slide up'], ['slide-down', 'Slide down'], ['zoom', 'Zoom out']]} />
        <SelectF label="Speed" value={design.speed} onChange={key('speed')} def="Normal" options={[['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']]} />
        <NumF label="Close by itself after (seconds)" value={design.autoCloseSec} onChange={key('autoCloseSec')} min={0} max={3600} placeholder="Never" />
        {blocking && kind !== 'age_gate' && <BoolF label="Leave a small tab after it is closed" help="Visitors can open it again from the tab. It disappears once they sign up or copy the code." value={design.minimizable} onChange={v => patch({ minimizable: v })} />}
        {blocking && kind !== 'age_gate' && design.minimizable && <TextF label="Tab text" value={design.teaserText} onChange={key('teaserText')} max={60} placeholder="Get 10% off" />}
        {isBar && kind !== 'sticky_bar' && <BoolF label="Stay on top while scrolling" value={design.sticky} onChange={v => patch({ sticky: v })} />}
      </Section>
    </div>
  );
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const toLocalInput = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); if (Number.isNaN(d.getTime())) return ''; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

/** "Customer segment" choice for the audience: a popup shown only to signed-in customers inside one saved segment. */
function SegmentF({ storeId, value, onChange }: { storeId: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const [segments, setSegments] = useState<CustomerSegment[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    apiListSegments(storeId).then(r => { if (alive) setSegments(r.data.segments); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [storeId]);
  return (
    <Field label="Customer segment" help={failed ? 'Could not load your segments.' : 'Only signed-in customers in this segment see it. Guests never do.'}>
      <select className={inp} value={value ?? ''} onChange={e => onChange(e.target.value || undefined)}>
        <option value="">Everyone</option>
        {segments.map(sg => <option key={sg.id} value={sg.id}>{sg.name}</option>)}
        {value && !segments.some(sg => sg.id === value) && <option value={value}>(segment no longer exists)</option>}
      </select>
    </Field>
  );
}

export function RulesPanel({ rules, kind, storeId, onChange }: { rules: CampaignRules; kind: CampaignKind; storeId: string; onChange: (next: CampaignRules) => void }) {
  const patch = (p: Partial<CampaignRules>) => onChange({ ...rules, ...p });
  const sub = <K extends 'audience' | 'schedule' | 'frequency'>(k: K, key: string, v: unknown) => patch({ [k]: set(rules[k] as Props | undefined, key, v) } as Partial<CampaignRules>);
  const slot = KIND_INFO[kind].slot;
  const overlay = slot === 'overlay';
  const trigger = rules.trigger ?? (overlay && kind !== 'age_gate' ? 'delay' : 'load');
  const a = rules.audience ?? {};
  const s = rules.schedule ?? {};
  const days = s.days ?? [];
  const list = (v: string) => v.split(/[\n,]+/).map(x => x.trim()).filter(Boolean);

  return (
    <div className="flex flex-col">
      <Section title="When it appears">
        <SelectF label="Trigger" value={rules.trigger} def={trigger === 'load' ? 'As the page opens' : 'After a delay'} onChange={v => patch({ trigger: v as CampaignRules['trigger'] })} options={[['load', 'As the page opens'], ['delay', 'After a delay'], ['scroll', 'After scrolling'], ['exit', 'When the visitor is about to leave'], ['cart_add', 'When something is added to the cart'], ['click', 'When a link or button is clicked']]} />
        {trigger === 'delay' && <NumF label="Delay (seconds)" value={rules.delaySec} onChange={v => patch({ delaySec: v })} min={0} max={3600} placeholder="4" />}
        {trigger === 'scroll' && <NumF label="Scrolled (% of the page)" value={rules.scrollPct} onChange={v => patch({ scrollPct: v })} min={1} max={100} placeholder="50" />}
        {trigger === 'click' && (
          <div className="col-span-2 flex flex-col gap-1.5">
            <TextF label="Trigger name" value={rules.clickId} onChange={v => patch({ clickId: v?.replace(/[^a-z0-9_-]/gi, '') })} placeholder="offer" wide />
            <p className="m-0 rounded-lg bg-cream p-2 text-[11px] leading-snug text-slate">Add a menu or page link to <b>#popup-{rules.clickId || 'offer'}</b> (Navigation, custom link) and clicking it opens this popup.</p>
          </div>
        )}
        <NumF label="Show only from page view number" value={rules.minPageViews} onChange={v => patch({ minPageViews: v })} min={1} max={100} placeholder="1" help="For example 3 = from the visitor's third page." />
        <NumF label="Priority" value={rules.priority} onChange={v => patch({ priority: v })} min={0} max={1000} placeholder="0" help="When several popups are due, the higher number goes first." />
      </Section>

      <Section title="Which pages">
        <SelectF label="Show on" value={rules.pages} def="Every page" onChange={v => patch({ pages: v as CampaignRules['pages'] })} options={[['all', 'Every page'], ['home', 'Home page'], ['product', 'Product pages'], ['collection', 'Collection pages'], ['cart', 'Cart page'], ['blog', 'Blog pages'], ['custom', 'Only the pages I list']]} />
        {rules.pages === 'custom' && <label className="col-span-2 flex flex-col gap-1 text-[11.5px] text-slate"><span className="font-medium">Pages (one per line, * = anything)</span><textarea className={`${inp} font-mono`} rows={4} placeholder={'/collections/*\n/product/summer-dress'} value={(rules.pageList ?? []).join('\n')} onChange={e => patch({ pageList: list(e.target.value) })} /></label>}
        <label className="col-span-2 flex flex-col gap-1 text-[11.5px] text-slate"><span className="font-medium">Never show on (one per line)</span><textarea className={`${inp} font-mono`} rows={2} placeholder="/checkout" value={(rules.excludePaths ?? []).join('\n')} onChange={e => patch({ excludePaths: list(e.target.value) })} /></label>
        {overlay && kind !== 'age_gate' && <p className="col-span-2 m-0 text-[10.5px] text-slate">Popups never open on checkout or sign-in pages unless you list that page above.</p>}
      </Section>

      <Section title="Who sees it" defaultOpen={false}>
        <SelectF label="Visitor" value={a.visitor} def="Everyone" onChange={v => sub('audience', 'visitor', v)} options={[['new', 'New visitors'], ['returning', 'Returning visitors']]} />
        <SelectF label="Signed in" value={a.auth} def="Everyone" onChange={v => sub('audience', 'auth', v)} options={[['guest', 'Not signed in'], ['logged_in', 'Signed in']]} />
        <SelectF label="Cart" value={a.cart} def="Any" onChange={v => sub('audience', 'cart', v)} options={[['empty', 'Empty cart'], ['has_items', 'Has items']]} />
        <SelectF label="Device" value={a.devices} def="All devices" onChange={v => sub('audience', 'devices', v)} options={[['desktop', 'Desktop and tablet'], ['mobile', 'Phones']]} />
        <SegmentF storeId={storeId} value={a.segmentId} onChange={v => sub('audience', 'segmentId', v)} />
        <NumF label="Cart worth at least" value={a.cartMinValue} onChange={v => sub('audience', 'cartMinValue', v)} min={0} max={100000000} placeholder="0" />
        <Field label="Countries (codes, comma separated)" help="Like PK, AE, GB. Empty = everywhere."><input className={inp} defaultValue={(a.countries ?? []).join(', ')} key={(a.countries ?? []).join(',')} onBlur={e => sub('audience', 'countries', list(e.target.value).map(x => x.toUpperCase()).filter(x => /^[A-Z]{2}$/.test(x)))} /></Field>
        <Field label="Languages (codes, comma separated)" help="Like en, ur, ar. Empty = all."><input className={inp} defaultValue={(a.languages ?? []).join(', ')} key={(a.languages ?? []).join(',')} onBlur={e => sub('audience', 'languages', list(e.target.value).map(x => x.toLowerCase()).filter(x => /^[a-z]{2,3}(-[a-z]{2,4})?$/.test(x)))} /></Field>
      </Section>

      <Section title="Schedule">
        <Field label="Starts"><input type="datetime-local" className={inp} value={toLocalInput(s.startAt)} onChange={e => sub('schedule', 'startAt', e.target.value ? new Date(e.target.value).toISOString() : undefined)} /></Field>
        <Field label="Ends"><input type="datetime-local" className={inp} value={toLocalInput(s.endAt)} onChange={e => sub('schedule', 'endAt', e.target.value ? new Date(e.target.value).toISOString() : undefined)} /></Field>
        <div className="col-span-2 flex flex-wrap items-center gap-1.5">
          <span className="w-full text-[11.5px] font-medium text-slate">Only on these days (store time zone)</span>
          {DAYS.map((d, i) => { const on = days.includes(i); return <button key={d} type="button" aria-pressed={on} onClick={() => sub('schedule', 'days', on ? days.filter(x => x !== i) : [...days, i].sort())} className={`rounded-full border px-2.5 py-1 text-[11.5px] ${on ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone text-slate'}`}>{d}</button>; })}
        </div>
        <Field label="From time"><input type="time" className={inp} value={s.fromTime ?? ''} onChange={e => sub('schedule', 'fromTime', e.target.value || undefined)} /></Field>
        <Field label="Until time"><input type="time" className={inp} value={s.toTime ?? ''} onChange={e => sub('schedule', 'toTime', e.target.value || undefined)} /></Field>
      </Section>

      <Section title="How often">
        <SelectF label="Show it" value={rules.frequency?.mode} def={kind === 'age_gate' ? 'Every 30 days' : overlay ? 'Once per visit' : 'On every page'} onChange={v => sub('frequency', 'mode', v)} options={[['always', 'Every time'], ['session', 'Once per visit'], ['once', 'Only once ever'], ['days', 'Again after some days']]} />
        {rules.frequency?.mode === 'days' && <NumF label="Days between" value={rules.frequency?.days} onChange={v => sub('frequency', 'days', v)} min={1} max={365} placeholder="7" />}
        {kind !== 'age_gate' && <SelectF label="After the visitor acts (subscribes, copies a code)" value={rules.frequency?.afterConvert} def="Never show again" onChange={v => sub('frequency', 'afterConvert', v)} options={[['normal', 'Follow the rule above']]} />}
      </Section>
    </div>
  );
}
