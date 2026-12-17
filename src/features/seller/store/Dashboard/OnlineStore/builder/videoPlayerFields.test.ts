import { it, expect } from 'vitest';
import { videoPlayerFields } from './videoPlayerFields';
import { BLOCK_SCHEMAS, SECTION_META_BY_TYPE } from './sectionRegistry';
const base = videoPlayerFields().map(f => f.key);
const has = (fs: { key: string }[]) => base.filter(k => !fs.some(f => f.key === k));
it('video block in text and blog posts has the shared video options', () => { expect(has(BLOCK_SCHEMAS.video)).toEqual([]); });
it('Video section has the shared video options', () => { expect(has(SECTION_META_BY_TYPE.video.settingsSchema)).toEqual([]); });
it('Free Layout item has the shared video options', () => { expect(has(BLOCK_SCHEMAS.layout_item)).toEqual([]); });
it('the shared set covers width, corners, fit, autoplay, repeat, trim and controls', () => { for (const k of ['width','corners','cornersPx','fit','autoplay','loop','showControls','videoStart']) expect(base).toContain(k); });
