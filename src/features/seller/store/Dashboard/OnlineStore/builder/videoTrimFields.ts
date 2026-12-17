import type { FieldSchema } from './SchemaForm';

type Keys = { start: string; end: string; progress: string };

/** The three "play only this part" fields every video place offers: start second, end second, progress bar.
 *  Seconds, nothing typed = the whole video. Key names differ per place (hero slide, section background). */
export function videoTrimFields(
  keys: Keys = { start: 'videoStart', end: 'videoEnd', progress: 'showProgress' },
  opts: { showIf?: (s: Record<string, any>) => boolean; suffix?: string } = {}, // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored settings
): FieldSchema[] {
  const { showIf, suffix = '' } = opts;
  return [
    { key: keys.start, kind: 'number', label: `Start at (seconds)${suffix}`, min: 0, max: 86400, step: 1, half: true, placeholder: '0', hint: 'The video starts from this second, for example 90 = 1:30. Empty = from the beginning.', showIf } as FieldSchema,
    { key: keys.end, kind: 'number', label: `Stop at (seconds)${suffix}`, min: 0, max: 86400, step: 1, half: true, placeholder: 'Till the end', hint: 'The video stops (or repeats) at this second. Empty = plays till the end. For YouTube this also works; for Vimeo only the start time works.', showIf } as FieldSchema,
    { key: keys.progress, kind: 'checkbox', label: 'Show a progress bar', defaultOff: true, hint: 'A thin bar that shows how much of the video has played. It works for uploaded files and .mp4 links (not for YouTube / Vimeo, which have their own bar).', showIf } as FieldSchema,
  ];
}
