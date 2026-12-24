/* eslint-disable @typescript-eslint/no-explicit-any -- each theme hands over its own colour set */
import { createContext, useContext, useId, type ButtonHTMLAttributes, type ComponentType, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { readableOn } from '../contact/contactCard';

/**
 * The form pieces a theme already owns (its labelled field, text input, select, textarea and button). Every theme ships the same
 * five under its own look, so the review form is drawn with the theme's OWN controls and only the arrangement is the skin's.
 */
export interface FieldRenderProps { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }
export interface FormKit {
  Field: (p: { label: string; hint?: ReactNode; error?: string | null; required?: boolean; children: (a: FieldRenderProps) => ReactNode }) => ReactNode;
  TextInput: ComponentType<InputHTMLAttributes<HTMLInputElement>>;
  SelectInput: ComponentType<SelectHTMLAttributes<HTMLSelectElement>>;
  TextArea: ComponentType<TextareaHTMLAttributes<HTMLTextAreaElement>>;
  PillButton: ComponentType<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost'; loading?: boolean; full?: boolean }>;
}

// ── The neutral kit (used by a theme that has no skin of its own): plain controls that read the colours of the section ──

export const NeutralColorsCtx = createContext<any>(null);
const useC = () => useContext(NeutralColorsCtx) ?? {};
const line = (c: any) => c?.border ?? 'rgba(127,127,127,.35)';

function neutralControl(c: any) {
  return { width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 10, border: `1px solid ${line(c)}`, background: 'transparent', color: c?.ink ?? 'inherit', font: 'inherit', fontSize: 16 } as const;
}

const NeutralField: FormKit['Field'] = ({ label, hint, error, children }) => {
  const id = useId();
  const c = useC();
  return (
    <div>
      <label htmlFor={id} style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 600, color: c.ink ?? 'inherit' }}>{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined })}
      {(error || hint) && <p id={`${id}-note`} role={error ? 'alert' : undefined} className="m-0 mt-1 text-[12.5px]" style={{ color: error ? '#b42318' : c.inkMuted ?? 'inherit' }}>{error ?? hint}</p>}
    </div>
  );
};
const NeutralInput = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} style={{ ...neutralControl(useC()), ...p.style }} />;
const NeutralSelect = ({ children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} style={{ ...neutralControl(useC()), ...p.style }}>{children}</select>;
const NeutralTextArea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} style={{ ...neutralControl(useC()), minHeight: 110, resize: 'vertical', ...p.style }} />;
const NeutralButton = ({ children, variant = 'primary', loading, full, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost'; loading?: boolean; full?: boolean }) => {
  const c = useC();
  const accent = c.accent ?? '#111';
  const solid = variant === 'primary';
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} className="cursor-pointer rounded-[10px] px-6 py-3 text-[16px] font-semibold disabled:opacity-60"
      style={{ width: full ? '100%' : undefined, border: solid ? 0 : `1px solid ${line(c)}`, background: solid ? accent : 'transparent', color: solid ? readableOn(accent) : c.ink ?? 'inherit', font: 'inherit', fontWeight: 600, ...rest.style }}>
      {loading && <Loader2 size={16} className="me-2 inline animate-spin" aria-hidden />}{children}
    </button>
  );
};

export const neutralKit: FormKit = { Field: NeutralField, TextInput: NeutralInput, SelectInput: NeutralSelect, TextArea: NeutralTextArea, PillButton: NeutralButton };
