import type { Section } from '@/api/services/storefrontTypes';

/** A fresh 24-character hex id in the shape the server uses for sections and blocks (timestamp + random).
 *  The server keeps an id the client sends (it already does for every saved section), so a section or block created
 *  in the editor has the SAME id before and after its first save: the preview does not rebuild it and the selection
 *  does not jump when the autosave answers. */
export function newObjectId(): string {
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return time + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/** Gives every section and block that has no id one. Works IN PLACE on the items that lack an id (they are always
 *  brand-new objects made a moment ago), so the caller's own references to them (for example the Undo of "Section added")
 *  keep matching. Returns the same array. */
export function ensureIds(sections: Section[]): Section[] {
  for (const section of sections) {
    if (!section._id) section._id = newObjectId();
    if (Array.isArray(section.blocks)) {
      for (const block of section.blocks) if (!block._id) block._id = newObjectId();
    }
  }
  return sections;
}
