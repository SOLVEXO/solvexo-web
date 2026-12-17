import type { FieldSchema } from './SchemaForm';
import { videoTrimFields } from './videoTrimFields';

type Show = (s: Record<string, any>) => boolean; // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored settings

/** The ONE set of video options every place with a content video offers (Video section, video in text / blog, Free Layout item):
 *  link or upload, cover image, width, shape, corners, fit, autoplay, repeat, play-only-this-part, controls, caption.
 *  All of them are drawn by `VideoBody`, so a choice made here looks the same on every page and theme.
 *  `showIf` hides the whole group (e.g. only when a Free Layout item is a video). */
export function videoPlayerFields(opts: { showIf?: Show; defaultWidthNote?: string } = {}): FieldSchema[] {
  const gate = (extra?: Show): Show | undefined => {
    const base = opts.showIf;
    if (!base && !extra) return undefined;
    return s => (base ? base(s) : true) && (extra ? extra(s) : true);
  };
  const fields: FieldSchema[] = [
    { key: 'videoUrl', kind: 'url', label: 'Video URL', hint: 'Any video link (YouTube, Vimeo, or a direct .mp4 link) — or upload a file below', placeholder: 'https://…', showIf: gate(s => !s.videoFileUrl) },
    { key: 'videoFileUrl', kind: 'video', label: 'Upload video file', hint: 'MP4 / WebM / MOV, up to 100MB. Replaces the link above.', showIf: gate() },
    { key: 'coverImageUrl', kind: 'image', label: 'Cover image', hint: 'Shown before the video plays. For a YouTube/Vimeo link the video loads only when the visitor clicks it.', showIf: gate() },
    { key: 'width', kind: 'select', label: 'Video width', hint: opts.defaultWidthNote, showIf: gate(), options: [
      { value: 'narrow', label: 'Narrow (720 px)' }, { value: 'standard', label: 'Standard (960 px)' }, { value: 'wide', label: 'Wide (1200 px)' }, { value: 'full', label: 'Full width' },
    ] },
    { key: 'aspectRatio', kind: 'select', label: 'Aspect ratio', showIf: gate(), options: [
      { value: '16:9', label: '16:9 (widescreen)' }, { value: '21:9', label: '21:9 (cinema)' }, { value: '4:3', label: '4:3' }, { value: '1:1', label: '1:1 (square)' }, { value: '9:16', label: '9:16 (portrait)' },
    ] },
    { key: 'corners', kind: 'select', label: 'Corners', showIf: gate(), options: [
      { value: '', label: 'Theme default' }, { value: 'none', label: 'Square' }, { value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' },
    ] },
    { key: 'cornersPx', kind: 'number', label: 'Or your own corner roundness (px)', min: 0, max: 500, slide: [0, 80], placeholder: 'Uses the choice above', showIf: gate() },
    { key: 'fit', kind: 'select', label: 'Video fit (uploaded file)', hint: 'Fill crops the edges to cover the box. Contain shows the whole video.', showIf: gate(), options: [
      { value: 'cover', label: 'Fill the box' }, { value: 'contain', label: 'Show whole video' },
    ] },
    { key: 'autoplay', kind: 'checkbox', label: 'Play automatically (muted)', defaultOff: true, showIf: gate() },
    { key: 'loop', kind: 'checkbox', label: 'Repeat the video', defaultOff: true, showIf: gate() },
    ...videoTrimFields(undefined, { showIf: gate(), videoKeys: ['videoFileUrl', 'videoUrl'] }),
    { key: 'showControls', kind: 'checkbox', label: 'Show player controls', showIf: gate() },
    { key: 'caption', kind: 'text', label: 'Caption (optional)', placeholder: 'Shown under the video', maxLength: 200, showIf: gate() },
  ];
  return fields;
}
