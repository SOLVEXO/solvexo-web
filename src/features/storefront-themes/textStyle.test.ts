import { describe, it, expect } from 'vitest';
import { textStyle, TEXT_STYLE_CSS, weightValue } from './textStyle';
import { blockStyle } from './blockStyle';
import { sectionSpacing } from './sectionSpacing';

describe('textStyle', () => {
  it('returns nothing for an empty or unknown style', () => {
    expect(textStyle(undefined, 'b').classes).toEqual([]);
    expect(textStyle({ foo: 1 }, 's').classes).toEqual([]);
  });

  it('accepts any weight 1-1000 and the old named weights', () => {
    expect(weightValue(850)).toBe('850');
    expect(weightValue(5000)).toBe('1000');
    expect(weightValue('bold')).toBe('700');
    const r = textStyle({ fontWeight: 350 }, 'b');
    expect(r.vars['--ts-fw']).toBe('350');
    expect(r.classes).toContain('ts-fw');
  });

  it('italic 0 forces upright, more tilts', () => {
    expect(textStyle({ italic: 0 }, 'b').vars['--ts-fi']).toBe('normal');
    expect(textStyle({ italic: 12 }, 'b').vars['--ts-fi']).toBe('oblique 12deg');
  });

  it('wide ranges: very large size and negative spacing are kept', () => {
    const r = textStyle({ textSize: 900, letterSpacing: -4 }, 'b');
    expect(r.vars['--ts-tsz']).toBe('900px');
    expect(r.vars['--ts-ls']).toBe('-4px');
  });

  it('drops unsafe font names and bad colours', () => {
    expect(textStyle({ fontFamily: 'x";}body{display:none' }, 'b').classes).toEqual([]);
    expect(textStyle({ textShadowColor: 'red', textShadowBlur: 4 }, 'b').vars['--ts-sh']).toContain('rgba(0,0,0,.35)');
  });

  it('builds shadow, outline and gradient', () => {
    const r = textStyle({ textShadowX: 1, textShadowY: 2, textShadowBlur: 3, textShadowColor: '#112233', textStrokeWidth: 2, textStrokeColor: '#ffffff', textGradFrom: '#ff0000', textGradTo: '#0000ff', textGradAngle: 45 }, 's');
    expect(r.vars['--ts-sh']).toBe('1px 2px 3px #112233');
    expect(r.vars['--ts-stw']).toBe('2px');
    expect(r.vars['--ts-gra']).toBe('45deg');
    expect(r.classes).toEqual(expect.arrayContaining(['ts-s', 'ts-sh', 'ts-st', 'ts-gr']));
  });

  it('block Style and section settings both carry it', () => {
    const b = blockStyle({ fontWeight: 650, italic: 10, textAlign: 'justify' });
    expect(b?.className).toContain('ts-fw');
    expect(b?.className).toContain('bs-ta-j');
    const sec = sectionSpacing({ textStyle: { letterSpacing: 3 } });
    expect(sec.className).toContain('ts-ls');
    expect((sec.style as Record<string, string>)['--ts-ls']).toBe('3px');
  });

  it('keeps the old direct-children size working unless the new one is set', () => {
    expect(blockStyle({ fontSize: 20 })?.className).toContain('bs-fs');
    expect(blockStyle({ fontSize: 20, textSize: 30 })?.className).not.toContain('bs-fs');
  });

  it('css has block rules more specific than section rules', () => {
    expect(TEXT_STYLE_CSS).toContain('.ts-fw.ts-b.ts-b.ts-b');
    expect(TEXT_STYLE_CSS).toContain('.ts-fw.ts-s :is(');
  });
});
