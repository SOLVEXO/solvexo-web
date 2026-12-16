import { describe, it, expect } from 'vitest';
import { cardLook, CARD_LOOK_CSS } from './cardLook';
import { sectionSpacing } from './sectionSpacing';

describe('cardLook', () => {
  it('turns options into classes + vars and ignores bad values', () => {
    const r = cardLook({ bg: '#ffffff', borderWidth: 2, shadowX: 6, shadowY: 6, shadowBlur: 0, shadowColor: '#000000', rotate: -2, hover: 'straighten', radius: 'x', borderColor: 'red' });
    expect(r.classes).toEqual(expect.arrayContaining(['sx-cl', 'sx-cl-bg', 'sx-cl-bw', 'sx-cl-sh', 'sx-cl-rot', 'sx-cl-h-straighten']));
    expect(r.classes).not.toContain('sx-cl-r');
    expect(r.vars['--cl-sh']).toBe('6px 6px 0px #000000');
    expect(r.vars['--cl-bc']).toBe('#000000');
    expect(CARD_LOOK_CSS).toContain('.sx-cl-bg');
  });
  it('is empty by default and reaches the section wrapper', () => {
    expect(cardLook(undefined).classes).toEqual([]);
    expect(cardLook({ hover: 'none' }).classes).toEqual([]);
    expect(sectionSpacing({ cardLook: { radius: 20 } } as never).className).toContain('sx-cl-r');
  });
});
