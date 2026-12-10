import { createContext, useContext, useSyncExternalStore } from 'react';

/** Unsaved checkout/cart form settings of the Customize editor. Every change shows in the preview at once (no Save, no refresh). */
export interface EditorDraft {
  checkoutForm?: Partial<Record<string, 'required' | 'optional' | 'hidden'>> | null;
  checkoutLabels?: Partial<Record<string, string>> | null;
  checkoutFields?: { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }[];
  checkoutThankYou?: string;
  cartSettings?: { freeShippingAbove?: number | null; message?: string } | null;
}

let draft: EditorDraft | null = null;
const subs = new Set<() => void>();
export function setEditorDraft(d: EditorDraft | null) { draft = d; subs.forEach(f => f()); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useEditorDraft(): EditorDraft | null { return useSyncExternalStore(subscribe, () => draft, () => null); }

/** True while a theme page is drawn inside the Customize editor: no real checkout, no sign-in call, nothing is sent. */
export const EditorPreviewCtx = createContext(false);
export const useEditorPreview = () => useContext(EditorPreviewCtx);
