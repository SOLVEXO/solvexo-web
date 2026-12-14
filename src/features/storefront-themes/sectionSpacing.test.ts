import { describe, it, expect } from 'vitest';
import { sectionSpacing, sectionAnchorId, sectionScopedCss, SECTION_SPACING_CSS } from './sectionSpacing';
import { copyText, showEyebrow } from './sectionCopy';

describe('sectionSpacing', () => {
  it('adds nothing when no design setting is set', () => {
    expect(sectionSpacing({})).toEqual({ className: '', style: { marginTop: undefined, marginBottom: undefined } });
  });

  it('maps spacing, full width and show-on to classes', () => {
    const r = sectionSpacing({ spacingTop: 0, spacingBottom: 24, fullWidth: true, visibility: 'desktop' });
    expect(r.className.split(' ').sort()).toEqual(['sx-full', 'sx-hide-m']);
    // outside space is a margin; the section's own padding is left alone
    expect(r.style).toMatchObject({ marginTop: 0, marginBottom: 24 });
    expect(r.style).not.toHaveProperty('paddingTop');
  });

  it('space above/below may be negative (a margin that pulls the section closer); inner padding never is', () => {
    expect(sectionSpacing({ spacingTop: -40, spacingBottom: -8 }).style).toMatchObject({ marginTop: -40, marginBottom: -8 });
    const phone = sectionSpacing({ spacingTopMobile: -24, spacingBottomMobile: -200 });
    expect(phone.className.split(' ').sort()).toEqual(['sx-mb-m', 'sx-mt-m']);
    expect(phone.style).toMatchObject({ '--sx-mtm': '-24px', '--sx-mbm': '-160px' }); // clamped to the -160 limit
    expect(sectionSpacing({ paddingTopMobile: -10, paddingBottomMobile: -10 }).className).toBe(''); // a negative padding is ignored
  });

  it('inner padding replaces the own padding of the section through CSS variables', () => {
    const r = sectionSpacing({ paddingTop: 12, paddingBottom: 0 });
    expect(r.className.split(' ').sort()).toEqual(['sx-pad-b', 'sx-pad-t']);
    expect(r.style).toMatchObject({ '--sx-pt': '12px', '--sx-pb': '0px' });
    expect(sectionSpacing({ visibility: 'mobile' }).className).toBe('sx-hide-d');
  });

  it('only uses https background images, with a capped overlay', () => {
    expect(sectionSpacing({ backgroundImageUrl: 'javascript:alert(1)' }).style.backgroundImage).toBeUndefined();
    const r = sectionSpacing({ backgroundImageUrl: 'https://cdn.x/a.jpg', backgroundOverlay: 200 });
    expect(r.style.backgroundImage).toBe('linear-gradient(rgba(0,0,0,0.8),rgba(0,0,0,0.8)),url("https://cdn.x/a.jpg")');
  });

  it('cleans the anchor id', () => {
    expect(sectionAnchorId({ anchorId: ' our story!' })).toBe('ourstory');
    expect(sectionAnchorId({ anchorId: '' })).toBeUndefined();
  });

  it('scopes custom CSS to the section and strips "<"', () => {
    expect(sectionScopedCss({ customCss: 'h2{color:red}' }, 'abc')).toBe('[data-sx="abc"]{h2{color:red}}');
    expect(sectionScopedCss({ customCss: '</style><script>' }, 'abc')).not.toContain('<');
    expect(sectionScopedCss({}, 'abc')).toBeNull();
  });
});

describe('sectionCopy', () => {
  it('falls back to the theme text when blank', () => {
    expect(copyText({}, 'eyebrow', 'Good to know')).toBe('Good to know');
    expect(copyText({ eyebrow: '  ' }, 'eyebrow', 'Good to know')).toBe('Good to know');
    expect(copyText({ eyebrow: 'Need help?' }, 'eyebrow', 'Good to know')).toBe('Need help?');
  });

  it('hides the eyebrow only when switched off', () => {
    expect(showEyebrow({})).toBe(true);
    expect(showEyebrow({ showEyebrow: false })).toBe(false);
  });
});

describe('sectionSpacing show-on', () => {
  it.each([
    ['all', ''], ['desktop', 'sx-hide-m'], ['mobile', 'sx-hide-d'],
    ['tablet', 'sx-hide-m sx-hide-w'], ['large', 'sx-hide-m sx-hide-t'], ['mobile-tablet', 'sx-hide-w'],
  ])('%s -> %s', (visibility, classes) => {
    expect(sectionSpacing({ visibility }).className).toBe(classes);
  });
});

describe('section text/heading colour vs product cards', () => {
  it('colour rules skip anything inside a product card (article)', () => {
    expect(SECTION_SPACING_CSS).toContain('.sx-hc :is(h1,h2,h3,h4,h5,h6):not(article *,[data-sx-surface] *){color:var(--sx-hc)!important}');
    expect(SECTION_SPACING_CSS).toContain('label):not(article *,[data-sx-surface] *),.sx-tc span');
    expect(SECTION_SPACING_CSS).toContain('span:not(button *,a *,article *');
  });
  it('a section heading is matched but a card title is not', () => {
    document.body.innerHTML = '<div class="sx-hc"><h2 id="a">Section</h2><article><h3 id="b">Card</h3></article></div>';
    const sel = '.sx-hc :is(h1,h2,h3,h4,h5,h6):not(article *)';
    expect(document.querySelector(sel)?.id).toBe('a');
    expect(document.querySelectorAll(sel)).toHaveLength(1);
  });
});

describe('own-surface marker', () => {
  it('data-sx-surface content keeps its own colours', () => {
    document.body.innerHTML = '<div class="sx-tc"><label id="a">x</label><div data-sx-surface><label id="b">y</label><span id="c">z</span></div></div>';
    const sel = '.sx-tc :is(p,li,blockquote,td,th,dd,dt,small,figcaption,label):not(article *,[data-sx-surface] *)';
    expect(document.querySelector(sel)?.id).toBe('a');
    expect(document.querySelectorAll(sel)).toHaveLength(1);
    expect(SECTION_SPACING_CSS).toContain('[data-sx-surface] *');
  });
});

describe('product-grid colours', () => {
  it('maps eyebrow / filter / count / card text colours to classes and variables', () => {
    const r = sectionSpacing({ catalogLabelColor: '#111111', catalogFilterColor: '#222222', catalogCountColor: '#333333', catalogNameColor: '#444444' });
    expect(r.className.split(' ')).toEqual(expect.arrayContaining(['sx-eb', 'sx-cnt', 'sx-cink']));
    expect(r.style).toMatchObject({ '--sx-eb': '#111111', '--sx-filter': '#222222', '--sx-count': '#333333', '--sx-cink': '#444444' });
  });
  it('ignores values that are not a 6-digit hex colour', () => {
    const r = sectionSpacing({ catalogLabelColor: 'red', catalogFilterColor: 'url(x)', catalogCountColor: '', catalogNameColor: '#12' });
    expect(r.className).toBe('');
    expect(Object.keys(r.style).filter(k => k.startsWith('--sx-'))).toEqual([]);
  });
});

describe('Elements group (heading / text / button look)', () => {
  it('maps sizes and button settings to classes and variables', () => {
    const r = sectionSpacing({ elHeadingSize: 64, elHeadingSizeMobile: 30, elTextSize: 20, elTextSizeMobile: 15, elBtnBg: '#112233', elBtnColor: '#ffffff', elBtnFontSize: 18, elBtnHeight: 56, elBtnWidth: 260, elBtnRadius: 6 });
    expect(r.className.split(' ')).toEqual(expect.arrayContaining(['sx-hs', 'sx-hsm', 'sx-ts', 'sx-tsm', 'sx-bb', 'sx-bc', 'sx-bf', 'sx-bh', 'sx-bw', 'sx-br']));
    expect(r.className).not.toContain('sx-bfull');
    expect(r.style).toMatchObject({ '--sx-hs': '64px', '--sx-hsm': '30px', '--sx-ts': '20px', '--sx-tsm': '15px', '--sx-bb': '#112233', '--sx-bc': '#ffffff', '--sx-bf': '18px', '--sx-bh': '56px', '--sx-bw': '260px', '--sx-br': '6px' });
  });
  it('full width wins over a fixed width', () => {
    const r = sectionSpacing({ elBtnFull: true, elBtnWidth: 260 });
    expect(r.className.split(' ')).toContain('sx-bfull');
    expect(r.className.split(' ')).not.toContain('sx-bw');
  });
  it('ignores out-of-range or wrong-type values', () => {
    const r = sectionSpacing({ elHeadingSize: 5, elTextSize: '20', elBtnHeight: 500, elBtnBg: 'red' });
    expect(r.className).toBe('');
  });
  it('the CSS never recolours or resizes text inside product cards or buttons', () => {
    expect(SECTION_SPACING_CSS).toContain('.sx-hs.sx-hs :is(h1,h2,h3):not(article *,[data-sx-surface] *)');
    expect(SECTION_SPACING_CSS).toContain('[data-sx-btn] *)');
    expect(SECTION_SPACING_CSS).toContain('[data-sx-btn-wrap]>*');
  });
});
