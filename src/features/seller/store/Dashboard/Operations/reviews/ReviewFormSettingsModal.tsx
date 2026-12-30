import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Modal, Select, Textarea, Toggle } from '@/components/comman/ui';
import {
  apiSaveReviewLinkSettings, MAX_REVIEW_EXTRA_QUESTIONS,
  type ReviewContactMode, type ReviewExtraQuestion, type ReviewFormSettings,
} from '@/api/services/reviewLink';

interface Props {
  storeId: string;
  initial: ReviewFormSettings;
  /** The seller built the fields in Customize: the question switches here no longer drive the review page. */
  customFields?: boolean;
  onClose: () => void;
  onSaved: (form: ReviewFormSettings) => void;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="m-0 text-[13px] font-medium text-charcoal">{label}</p>
        {hint && <p className="m-0 mt-0.5 text-[11.5px] text-slate">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** What the customer sees on the review-link form. The contact (email or phone) and the spam checks are always on: they are not options. */
export function ReviewFormSettingsModal({ storeId, initial, customFields, onClose, onSaved }: Props) {
  const [f, setF] = useState<ReviewFormSettings>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof ReviewFormSettings>(key: K, value: ReviewFormSettings[K]) => setF(prev => ({ ...prev, [key]: value }));
  const setQuestion = (i: number, patch: Partial<ReviewExtraQuestion>) =>
    set('extraQuestions', f.extraQuestions.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));

  async function save() {
    setError('');
    if (f.extraQuestions.some(q => !q.label.trim())) { setError('Every extra question needs a text. Remove the empty one or write it.'); return; }
    if (!f.buttonText.trim()) { setError('The button needs a text.'); return; }
    setSaving(true);
    try {
      const { enabled: _enabled, ...patch } = f;
      void _enabled; // the on/off switch is saved from the card itself
      const res = await apiSaveReviewLinkSettings(storeId, patch);
      onSaved(res.data.form);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Please try again.');
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Review form"
      onClose={onClose}
      width={560}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving}>Save</Button>
        </>
      }
    >
      <p className="m-0 mb-3 text-[12.5px] leading-[1.5] text-slate">
        {customFields
          ? 'Your form fields are edited in Online Store → Customize → your review page. Here you set the contact type and what happens after sending.'
          : 'Choose what customers are asked. To rename, reorder or add fields, open your review page in Customize.'}
      </p>

      <div className="divide-y divide-bone">
        <Row label="Ask for" hint="How we know it is one real person">
          <Select value={f.contactMode} onChange={e => set('contactMode', e.target.value as ReviewContactMode)} wrapperClassName="w-[170px]" aria-label="Ask the customer for">
            <option value="either">Email or phone</option>
            <option value="email">Email only</option>
            <option value="phone">Phone only</option>
          </Select>
        </Row>
        {!customFields && <>
        <Row label="Ask for a comment">
          <Toggle checked={f.askComment} onChange={v => setF(p => ({ ...p, askComment: v, commentRequired: v ? p.commentRequired : false }))} ariaLabel="Ask for a comment" />
        </Row>
        {f.askComment && (
          <Row label="The comment is required" hint="Otherwise a customer can send only stars">
            <Toggle checked={f.commentRequired} onChange={v => set('commentRequired', v)} ariaLabel="The comment is required" />
          </Row>
        )}
        <Row label="Allow photos" hint="Up to 4 photos per review">
          <Toggle checked={f.askPhotos} onChange={v => set('askPhotos', v)} ariaLabel="Allow photos" />
        </Row>
        <Row label="Let them choose a product or service" hint="Off = every review is about your store">
          <Toggle checked={f.askProduct} onChange={v => set('askProduct', v)} ariaLabel="Let them choose a product or service" />
        </Row>
        </>}
      </div>

      {!customFields && <div className="mt-4">
        <p className="m-0 mb-1.5 text-[13px] font-semibold text-charcoal">Extra questions</p>
        {f.extraQuestions.length === 0 && <p className="m-0 mb-2 text-[12px] text-slate">None. For example: “How did you find us?”</p>}
        <div className="flex flex-col gap-2">
          {f.extraQuestions.map((q, i) => (
            <div key={q.id} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Input value={q.label} maxLength={120} placeholder="Your question" aria-label={`Extra question ${i + 1}`} onChange={e => setQuestion(i, { label: e.target.value })} />
              </div>
              <label className="flex shrink-0 items-center gap-1.5 text-[12px] text-graphite">
                <input type="checkbox" checked={q.required} onChange={e => setQuestion(i, { required: e.target.checked })} /> Required
              </label>
              <button
                type="button"
                aria-label={`Remove question ${i + 1}`}
                onClick={() => set('extraQuestions', f.extraQuestions.filter((_, idx) => idx !== i))}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-bone bg-white text-slate hover:text-error"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        {f.extraQuestions.length < MAX_REVIEW_EXTRA_QUESTIONS && (
          <button
            type="button"
            onClick={() => set('extraQuestions', [...f.extraQuestions, { id: `new${Date.now()}${f.extraQuestions.length}`, label: '', required: false }])}
            className="mt-2 inline-flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-[12.5px] font-semibold text-brand-orange"
          >
            <Plus size={13} /> Add a question
          </button>
        )}
      </div>}

      <div className="mt-4 grid grid-cols-1 gap-3">
        <Input label="Button text" value={f.buttonText} maxLength={30} onChange={e => set('buttonText', e.target.value)} />
        <Input label="After sending: title" value={f.thankYouTitle} maxLength={80} onChange={e => set('thankYouTitle', e.target.value)} />
        <Textarea label="After sending: message" value={f.thankYouText} maxLength={300} rows={2} onChange={e => set('thankYouText', e.target.value)} />
        <Input label="After sending, go to (optional)" value={f.redirectUrl} maxLength={500} placeholder="https://" inputMode="url" onChange={e => set('redirectUrl', e.target.value)} />
      </div>

      {error && <p role="alert" className="m-0 mt-3 text-[12.5px] text-error">{error}</p>}
    </Modal>
  );
}
