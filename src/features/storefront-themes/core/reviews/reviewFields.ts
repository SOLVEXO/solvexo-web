/**
 * The seller-built review form: `settings.fields` on a `review_form` section. Built-in parts have fixed ids (rename, reorder,
 * remove; the stars always stay), everything else is the seller's own question. A section without `fields` keeps the form set
 * in Reviews → Customize questions. Keep in step with the API (rating/review-fields.util.ts).
 */
export type ReviewFieldType = 'text' | 'textarea' | 'number' | 'date' | 'dropdown' | 'radio' | 'checkbox' | 'rating' | 'name';

export interface ReviewField {
  id: string;
  type: ReviewFieldType;
  label: string;
  required?: boolean;
  width?: 'full' | 'half';
  placeholder?: string;
  helpText?: string;
  options?: string[];
}

export const MAX_REVIEW_FIELDS = 20;
export const CORE_IDS = ['rv_rating', 'rv_name', 'rv_contact', 'rv_about', 'rv_comment', 'rv_photos'] as const;
export type CoreId = (typeof CORE_IDS)[number];
export const isCoreField = (id: string): id is CoreId => (CORE_IDS as readonly string[]).includes(id);

/** The words a built-in field starts with. While the seller keeps them, shoppers see them in their own language. */
export const CORE_DEFAULTS: Record<CoreId, ReviewField> = {
  rv_rating: { id: 'rv_rating', type: 'rating', label: 'Your rating', required: true, width: 'full' },
  rv_name: { id: 'rv_name', type: 'name', label: 'Your name', required: true, width: 'half' },
  rv_contact: { id: 'rv_contact', type: 'text', label: 'Email or phone number', required: true, width: 'half' },
  rv_about: { id: 'rv_about', type: 'text', label: 'What is your review about?', required: false, width: 'full' },
  rv_comment: { id: 'rv_comment', type: 'textarea', label: 'Your review', required: false, width: 'full' },
  rv_photos: { id: 'rv_photos', type: 'text', label: 'Photos', required: false, width: 'full' },
};

export const CUSTOM_TYPES: { value: ReviewFieldType; label: string }[] = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long answer' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Choose one' },
  { value: 'checkbox', label: 'Tick boxes' },
];
export const hasChoices = (t: ReviewFieldType) => t === 'dropdown' || t === 'radio' || t === 'checkbox';

export function sellerFields(settings: Record<string, unknown> | undefined): ReviewField[] | null {
  return Array.isArray(settings?.fields) ? (settings!.fields as ReviewField[]) : null;
}

/** The list the editor starts from: exactly what the popup settings show today, so starting to edit changes nothing. */
export function fieldsFromSettings(form: {
  askComment: boolean; commentRequired: boolean; askPhotos: boolean; askProduct: boolean; extraQuestions: { id: string; label: string; required: boolean }[];
}): ReviewField[] {
  const out: ReviewField[] = [CORE_DEFAULTS.rv_rating, CORE_DEFAULTS.rv_name, CORE_DEFAULTS.rv_contact];
  if (form.askProduct) out.push(CORE_DEFAULTS.rv_about);
  if (form.askComment) out.push({ ...CORE_DEFAULTS.rv_comment, required: form.commentRequired });
  form.extraQuestions.forEach((q, i) => out.push({ id: `q_${i + 1}_${Date.now().toString(36)}`, type: 'text', label: q.label, required: q.required, width: 'full' }));
  if (form.askPhotos) out.push(CORE_DEFAULTS.rv_photos);
  return out;
}

/** What is wrong with the list, in the seller's words (null = it can be saved). */
export function reviewFieldsProblem(fields: ReviewField[]): string | null {
  for (const f of fields) {
    if (!f.label.trim()) return 'Every field needs a label.';
    if ((f.type === 'dropdown' || f.type === 'radio') && !(f.options ?? []).length) return `"${f.label}" needs at least one choice.`;
  }
  return null;
}
