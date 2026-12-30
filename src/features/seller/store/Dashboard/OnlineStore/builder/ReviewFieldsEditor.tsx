import { useState } from 'react';
import { ChevronDown, ChevronUp, Lock, Plus, Trash2 } from 'lucide-react';
import { Select } from '@/components/comman/ui';
import { apiGetReviewLinkSettings } from '@/api/services/reviewLink';
import {
  CORE_DEFAULTS, CORE_IDS, CUSTOM_TYPES, MAX_REVIEW_FIELDS, fieldsFromSettings, hasChoices, isCoreField, reviewFieldsProblem, sellerFields,
  type CoreId, type ReviewField, type ReviewFieldType,
} from '@/features/storefront-themes/core/reviews/reviewFields';

const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none focus:border-brand-orange';
const iconBtn = 'inline-flex size-7 items-center justify-center rounded-md border-none bg-transparent text-slate cursor-pointer hover:bg-cream disabled:opacity-30 disabled:cursor-default';
const textBtn = 'cursor-pointer border-none bg-transparent p-0 text-[12.5px] font-semibold text-brand-orange disabled:opacity-60';

const newId = () => `q_${Date.now().toString(36)}`;

const CORE_NAMES: Record<CoreId, string> = {
  rv_rating: 'Stars', rv_name: 'Name', rv_contact: 'Email or phone', rv_about: 'Product or service', rv_comment: 'Comment', rv_photos: 'Photos',
};

/**
 * The review form's fields: rename, reorder, remove and add, like any form builder. Until the seller starts editing here the
 * form keeps following Reviews → Customize questions, and "Use the standard form" goes back to that.
 */
export function ReviewFieldsEditor({ settings, set, storeId }: { settings: Record<string, unknown>; set: (patch: Record<string, unknown>) => void; storeId?: string }) {
  const fields = sellerFields(settings);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    if (!storeId) return;
    setStarting(true);
    setError('');
    try {
      const res = await apiGetReviewLinkSettings(storeId);
      set({ fields: fieldsFromSettings(res.data.form) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your current form. Please try again.');
    } finally {
      setStarting(false);
    }
  }

  if (!fields) {
    return (
      <div>
        <p className="m-0 mb-2 text-[12px] leading-[1.5] text-slate">The form follows Reviews → Customize questions. Edit the fields here to rename, reorder or add your own.</p>
        <button type="button" className={textBtn} onClick={() => void start()} disabled={starting}>{starting ? 'Loading…' : 'Edit form fields'}</button>
        {error && <p role="alert" className="m-0 mt-2 text-[12px] text-error">{error}</p>}
      </div>
    );
  }

  const save = (next: ReviewField[]) => set({ fields: next });
  const patch = (i: number, change: Partial<ReviewField>) => save(fields.map((f, idx) => (idx === i ? { ...f, ...change } : f)));
  const move = (i: number, by: number) => {
    const next = [...fields];
    const [f] = next.splice(i, 1);
    next.splice(i + by, 0, f);
    save(next);
  };
  const addCustom = () => save([...fields, { id: newId(), type: 'text', label: 'New question', required: false, width: 'full' }]);
  const missingCore = CORE_IDS.filter(id => !fields.some(f => f.id === id));
  const problem = reviewFieldsProblem(fields);
  const full = fields.length >= MAX_REVIEW_FIELDS;

  return (
    <div className="flex flex-col gap-2">
      {fields.map((f, i) => {
        const core = isCoreField(f.id);
        const stars = f.id === 'rv_rating';
        return (
          <div key={f.id} className="rounded-lg border border-bone bg-white p-2.5">
            <div className="mb-1.5 flex items-center gap-1">
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold uppercase tracking-wide text-slate">
                {core ? CORE_NAMES[f.id as CoreId] : 'Your question'}
              </span>
              <button type="button" className={iconBtn} aria-label={`Move ${f.label} up`} disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={14} /></button>
              <button type="button" className={iconBtn} aria-label={`Move ${f.label} down`} disabled={i === fields.length - 1} onClick={() => move(i, 1)}><ChevronDown size={14} /></button>
              {stars
                ? <span className="inline-flex size-7 items-center justify-center text-slate" title="A review always has stars"><Lock size={13} aria-label="Always on" /></span>
                : <button type="button" className={iconBtn} aria-label={`Remove ${f.label}`} onClick={() => save(fields.filter((_, idx) => idx !== i))}><Trash2 size={14} /></button>}
            </div>
            <input className={inp} value={f.label} maxLength={120} aria-label="Field label" onChange={e => patch(i, { label: e.target.value })} />

            {!core && (
              <div className="mt-2">
                <Select aria-label={`Type of ${f.label}`} value={f.type} options={CUSTOM_TYPES}
                  onChange={e => { const type = e.target.value as ReviewFieldType; patch(i, { type, options: hasChoices(type) ? f.options ?? (type === 'checkbox' ? [] : ['Option 1', 'Option 2']) : undefined }); }} />
              </div>
            )}
            {!core && hasChoices(f.type) && (
              <textarea className={`${inp} mt-2`} rows={3} aria-label={`Choices of ${f.label}`} placeholder="One choice per line"
                value={(f.options ?? []).join('\n')}
                onChange={e => patch(i, { options: e.target.value.split('\n').map(o => o.slice(0, 60)) })}
                onBlur={() => patch(i, { options: [...new Set((f.options ?? []).map(o => o.trim()).filter(Boolean))] })} />
            )}

            {!stars && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[12px] text-graphite">
                  <input type="checkbox" checked={!!f.required} onChange={e => patch(i, { required: e.target.checked })} /> Required
                </label>
                <Select aria-label={`Width of ${f.label}`} wrapperClassName="w-[120px]" value={f.width ?? 'full'}
                  options={[{ value: 'full', label: 'Full width' }, { value: 'half', label: 'Half width' }]}
                  onChange={e => patch(i, { width: e.target.value as ReviewField['width'] })} />
              </div>
            )}
          </div>
        );
      })}

      {!fields.some(f => f.id === 'rv_contact') && (
        <p className="m-0 text-[12px] text-warning">Without an email or phone, the same person can send a review again and again. Every review still waits for your approval.</p>
      )}
      {problem && <p role="alert" className="m-0 text-[12px] text-error">{problem}</p>}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" className={`${textBtn} inline-flex items-center gap-1`} onClick={addCustom} disabled={full}><Plus size={13} /> Add a question</button>
        {missingCore.map(id => (
          <button key={id} type="button" className={`${textBtn} inline-flex items-center gap-1`} disabled={full} onClick={() => save([...fields, CORE_DEFAULTS[id]])}><Plus size={13} /> {CORE_NAMES[id]}</button>
        ))}
      </div>
      <button type="button" className="cursor-pointer self-start border-none bg-transparent p-0 text-[12px] text-slate underline" onClick={() => set({ fields: undefined })}>Use the standard form</button>
    </div>
  );
}
