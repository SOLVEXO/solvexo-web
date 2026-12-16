import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { CampaignBox } from '@/features/storefront/campaigns/CampaignView';
import { KIND_INFO, CAMPAIGN_KINDS, type CampaignKind, type ThemeTokens } from '@/features/storefront/campaigns/campaignTypes';
import { generateDesigns, PURPOSES, type DesignVariant, type PurposeKey } from './campaignAutoDesign';
import { AreaF, MediaF, SelectF, TextF } from './popupFields';

const noop = () => undefined;

/** A finished design drawn small (real renderer, scaled down) so the seller picks by looking. */
function Thumb({ variant, kind, tokens, storeId }: { variant: DesignVariant; kind: CampaignKind; tokens: ThemeTokens; storeId: string }) {
  const W = 1000; const scale = 0.34; const H = kind === 'top_bar' || kind === 'sticky_bar' ? 90 : 640;
  return (
    <div className="relative overflow-hidden rounded-xl border border-bone" style={{ height: Math.max(60, H * scale), background: 'linear-gradient(180deg,#f3f4f6,#e5e7eb)' }}>
      <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left', display: 'flex', alignItems: kind === 'top_bar' || kind === 'sticky_bar' ? 'flex-start' : 'center', justifyContent: 'center', padding: kind === 'top_bar' || kind === 'sticky_bar' ? 0 : 24, pointerEvents: 'none' }}>
        <div style={{ width: kind === 'fullscreen' || kind === 'top_bar' || kind === 'sticky_bar' ? '100%' : undefined, maxWidth: '100%' }}>
          <CampaignBox campaign={{ id: `thumb-${variant.key}`, kind, design: variant.design }} tokens={tokens} storeId={storeId} preview onAction={noop} onClose={noop} play={false} />
        </div>
      </div>
    </div>
  );
}

/**
 * "Auto design": say what you want to announce, get several finished designs, pick one. Used to create a popup and to swap a design
 * in the editor (the seller can change anything afterwards, nothing here is a locked template).
 */
export function AutoDesignModal({ storeId, tokens, mode, initialKind, initialText, onClose, onPick }: {
  storeId: string; tokens: ThemeTokens; mode: 'create' | 'replace'; initialKind?: CampaignKind; initialText?: { headline?: string; body?: string };
  onClose: () => void; onPick: (v: { name: string; kind: CampaignKind; variant: DesignVariant }) => void | Promise<void>;
}) {
  const first = PURPOSES.find(p => p.kind === initialKind) ?? PURPOSES[0];
  const [purpose, setPurpose] = useState<PurposeKey>(first.key);
  const preset = PURPOSES.find(p => p.key === purpose) ?? PURPOSES[0];
  const [kind, setKind] = useState<CampaignKind>(initialKind ?? preset.kind);
  const [headline, setHeadline] = useState(initialText?.headline || preset.headline);
  const [body, setBody] = useState(initialText?.body ?? preset.body);
  const [button, setButton] = useState(preset.button);
  const [href, setHref] = useState(preset.href);
  const [code, setCode] = useState('WELCOME10');
  const [image, setImage] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const choose = (key: PurposeKey) => {
    const p = PURPOSES.find(x => x.key === key)!;
    setPurpose(key); setKind(p.kind); setHeadline(p.headline); setBody(p.body); setButton(p.button); setHref(p.href);
  };
  const variants = useMemo(() => generateDesigns({ purpose, kind, headline, body, buttonLabel: button, buttonHref: href, code, imageUrl: image }), [purpose, kind, headline, body, button, href, code, image]);
  const pick = async (v: DesignVariant) => { setBusy(true); try { await onPick({ name: `${preset.label} - ${v.label}`.slice(0, 120), kind, variant: v }); } finally { setBusy(false); } };

  return (
    <Modal title={mode === 'create' ? 'New popup or banner' : 'Try other designs'} onClose={onClose} width={1120}>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col gap-3">
          <div>
            <p className="m-0 mb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-slate">What is it for?</p>
            <div className="flex flex-wrap gap-1.5">
              {PURPOSES.map(p => <button key={p.key} type="button" aria-pressed={p.key === purpose} onClick={() => choose(p.key)} className={`rounded-full border px-3 py-1 text-[12px] ${p.key === purpose ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone text-charcoal hover:bg-cream'}`}>{p.label}</button>)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="col-span-2"><SelectF label="Type" value={kind} onChange={v => v && setKind(v as CampaignKind)} def="Choose…" options={CAMPAIGN_KINDS.map(k => [k, KIND_INFO[k].label] as const)} help={KIND_INFO[kind].hint} /></div>
            <AreaF label="Headline" value={headline} onChange={v => setHeadline(v ?? '')} rows={2} max={400} />
            <AreaF label="Message" value={body} onChange={v => setBody(v ?? '')} rows={3} max={1000} />
            {purpose !== 'age' && purpose !== 'blank' && <TextF label="Button text (empty = no button)" value={button} onChange={v => setButton(v ?? '')} wide />}
            {purpose !== 'newsletter' && purpose !== 'age' && !!button && <TextF label="Button link" value={href} onChange={v => setHref(v ?? '')} wide placeholder="/collections" />}
            {purpose === 'discount_code' && <TextF label="Discount code" value={code} onChange={v => setCode(v ?? '')} wide />}
            <MediaF label="Your own picture (optional)" value={image} onChange={setImage} storeId={storeId} />
          </div>
          <p className="m-0 text-[11px] leading-snug text-slate">These are starting points. After you pick one, everything can be changed: text, pictures, colours, layout, motion and rules.</p>
        </div>
        <div>
          <p className="m-0 mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-charcoal"><Sparkles size={14} className="text-brand-orange" />Pick a design</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {variants.map(v => (
              <div key={v.key} className="flex flex-col gap-2 rounded-2xl border border-bone bg-white p-2.5">
                <Thumb variant={v} kind={kind} tokens={tokens} storeId={storeId} />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-charcoal">{v.label}</span>
                  <Button size="sm" loading={busy} onClick={() => pick(v)}>{mode === 'create' ? 'Use this design' : 'Switch to this'}</Button>
                </div>
              </div>
            ))}
          </div>
          {mode === 'replace' && <p className="mt-3 text-[11px] text-slate">Switching replaces the current design. You can undo it with Undo in the editor.</p>}
        </div>
      </div>
    </Modal>
  );
}
