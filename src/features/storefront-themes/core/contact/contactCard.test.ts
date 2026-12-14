import { describe, expect, it } from 'vitest';
import { brandColor, cardBoxStyle, formLookCss, hasFormLook, infoItemHref, resolveSocialLook, splitLayout } from './contactCard';

const colors = { ink: '#111111', inkMuted: '#666666', bg: '#ffffff', bgAlt: '#f4f4f4', border: '#dddddd' };

describe('cardBoxStyle', () => {
  it('uses the theme colours and defaults when the seller set nothing', () => {
    const s = cardBoxStyle({}, colors);
    expect(s.background).toBe('#f4f4f4');
    expect(s.color).toBe('#111111');
    expect(s.borderRadius).toBe(16);
    expect(s.padding).toBe(28);
    expect(s.border).toBe('none');
    expect(s.boxShadow).toBeUndefined();
  });

  it('applies the seller look and clamps numbers', () => {
    const s = cardBoxStyle({ cardBg: '#0b3c78', cardTextColor: '#ffffff', cardRadius: 999, cardPadding: -5, cardBorderColor: '#ff0000', cardShadow: 'strong' }, colors);
    expect(s.background).toBe('#0b3c78');
    expect(s.color).toBe('#ffffff');
    expect(s.borderRadius).toBe(60);
    expect(s.padding).toBe(0);
    expect(s.border).toBe('1px solid #ff0000');
    expect(s.boxShadow).toContain('rgba');
  });

  it('ignores a value that is not a real #RRGGBB colour', () => {
    expect(cardBoxStyle({ cardBg: 'url(javascript:alert(1))' }, colors).background).toBe('#f4f4f4');
  });
});

describe('resolveSocialLook', () => {
  it('follows the footer until the card sets its own', () => {
    const look = resolveSocialLook({}, { socialStyle: 'square', socialColor: 'brand', socialFilled: true, socialSize: 48 });
    expect(look).toMatchObject({ shape: 'rounded', color: 'brand', filled: true, size: 48 });
  });

  it('lets the card override the footer', () => {
    const look = resolveSocialLook({ socialShape: 'plain', socialColor: 'custom', socialCustomColor: '#123456', socialFilled: false, socialSize: 30 }, { socialStyle: 'circle', socialColor: 'brand', socialFilled: true, socialSize: 48 });
    expect(look).toMatchObject({ shape: 'plain', color: 'custom', customColor: '#123456', filled: false, size: 30 });
  });

  it('drops a custom colour that was never chosen', () => {
    expect(resolveSocialLook({ socialColor: 'custom' }).color).toBeNull();
  });
});

describe('formLookCss', () => {
  it('writes nothing when the seller set no look', () => {
    expect(hasFormLook({})).toBe(false);
    expect(formLookCss('cfx1', {})).toBe('');
  });

  it('writes a rule only for what was changed', () => {
    const css = formLookCss('cfx1', { buttonBg: '#0b3c78', buttonColor: '#ffffff', buttonFull: true, fieldRadius: 8 });
    expect(css).toContain('button[type=submit]:hover{background:#0b3c78 !important;color:#ffffff !important;width:100% !important}');
    expect(css).toContain('border-radius:8px !important');
    expect(css).not.toContain(' form{');
  });

  it('out-ranks a theme that styles its own controls', () => {
    expect(formLookCss('cfx1', { fieldBg: '#ffffff' })).toContain('.cfx1.cfx1.cfx1.cfx1 :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),select,textarea)');
  });

  it('drops the theme edge line when the form is rounded or filled without a border', () => {
    expect(formLookCss('cfx1', { formRadius: 20 })).toContain('border:none !important');
    expect(formLookCss('cfx1', { formRadius: 20, formBorderColor: '#ff0000' })).toContain('border:1px solid #ff0000 !important');
  });

  it('never lets a bad colour into the stylesheet', () => {
    const css = formLookCss('cfx1', { formBg: 'red;}body{display:none', buttonBg: 'expression(1)', fieldBg: '#abc' });
    expect(css).toBe('');
  });
});

describe('infoItemHref', () => {
  it('dials, writes or opens only when the value allows it', () => {
    expect(infoItemHref('phone', '+92 300 1234 567')).toBe('tel:+923001234567');
    expect(infoItemHref('email', 'info@shop.com')).toBe('mailto:info@shop.com');
    expect(infoItemHref('website', 'https://shop.com')).toBe('https://shop.com');
    expect(infoItemHref('website', 'javascript:alert(1)')).toBeNull();
    expect(infoItemHref('email', 'nope')).toBeNull();
    expect(infoItemHref('address', '101 Plaza')).toBeNull();
  });
});

describe('splitLayout + brandColor', () => {
  it('has sensible defaults and clamps the width', () => {
    expect(splitLayout({})).toEqual({ infoLeft: true, infoPercent: 40, gap: 24 });
    expect(splitLayout({ infoPosition: 'right', infoWidth: 99, layoutGap: 10 })).toEqual({ infoLeft: false, infoPercent: 60, gap: 10 });
  });

  it('keeps black brands readable', () => {
    expect(brandColor('facebook', '#fff')).toBe('#1877F2');
    expect(brandColor('x', '#fff')).toBe('#fff');
  });
});
