import client from '../client';

interface Wrapped<T> { data: T }
const base = '/api/pos/fleet/admin/release-notes';

export interface PosReleaseNote { _id: string; version: string; title: string; items: string[]; active: boolean; publishedAt: string }
export type PosReleaseNoteInput = Pick<PosReleaseNote, 'version' | 'title' | 'items' | 'active'>;

export const posReleaseNotes = {
  list: async () => ((await client.get(base)) as unknown as Wrapped<PosReleaseNote[]>).data,
  create: (body: PosReleaseNoteInput) => client.post(base, body),
  update: (id: string, body: PosReleaseNoteInput) => client.put(`${base}/${id}`, body),
  remove: (id: string) => client.delete(`${base}/${id}`),
};
