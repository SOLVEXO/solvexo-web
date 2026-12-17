import type { FieldSchema } from './SchemaForm';

type Keys = { start: string; end: string };

/** The "play only this part" bar every video place offers: one bar, two handles (start and stop). Nothing moved = the whole video.
 *  `videoKeys` = the settings keys that hold the video link, so the bar can read its length. */
export function videoTrimFields(
  keys: Keys = { start: 'videoStart', end: 'videoEnd' },
  opts: { showIf?: (s: Record<string, any>) => boolean; videoKeys?: string[] } = {}, // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored settings
): FieldSchema[] {
  return [
    { key: keys.start, endKey: keys.end, videoKeys: opts.videoKeys ?? ['videoFileUrl', 'videoUrl'], kind: 'videoRange', label: 'Play only this part', hint: 'Choose where the video starts and where it stops. Leave the dots at both ends to play the whole video.', showIf: opts.showIf } as FieldSchema,
  ];
}
