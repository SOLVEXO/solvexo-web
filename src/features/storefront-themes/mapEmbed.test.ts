import { describe, expect, it } from 'vitest';
import { googleEmbedSrc, mapCardPosition, mapDirectionsUrl, mapEmbedSrc, mapHasCardContent, mapInt } from './mapEmbed';

const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3620.5!2d67.0!3d24.8';

describe('mapEmbedSrc', () => {
  it('shows nothing until an address or embed link exists', () => {
    expect(mapEmbedSrc({})).toBeNull();
    expect(mapEmbedSrc({ address: '   ' })).toBeNull();
  });

  it('builds a keyless Google embed for a typed address', () => {
    const src = mapEmbedSrc({ address: 'Shahzaib Center, Urdu Bazar, Karachi', zoom: 17 });
    expect(src).toBe('https://www.google.com/maps?q=Shahzaib%20Center%2C%20Urdu%20Bazar%2C%20Karachi&z=17&t=m&output=embed');
  });

  it('uses the satellite type and clamps zoom', () => {
    expect(mapEmbedSrc({ address: 'x', mapType: 'satellite', zoom: 99 })).toContain('&z=20&t=k&');
    expect(mapEmbedSrc({ address: 'x', zoom: 1 })).toContain('&z=3&');
  });

  it('prefers a pasted Google embed link over the address', () => {
    expect(mapEmbedSrc({ address: 'somewhere', embedUrl: EMBED })).toBe(EMBED);
  });

  it('takes the src out of a pasted <iframe> and decodes &amp;', () => {
    const html = `<iframe src="${EMBED}&amp;hl=en" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`;
    expect(googleEmbedSrc(html)).toBe(`${EMBED}&hl=en`);
  });

  it('refuses anything that is not a Google Maps embed link', () => {
    expect(googleEmbedSrc('https://evil.example/maps/embed?pb=1')).toBeNull();
    expect(googleEmbedSrc('https://www.google.com.evil.example/maps/embed?pb=1')).toBeNull();
    expect(googleEmbedSrc('javascript:alert(1)')).toBeNull();
    expect(googleEmbedSrc('<iframe src="https://evil.example/x"></iframe>')).toBeNull();
    // a bad embed link falls back to the address, never to the bad link
    expect(mapEmbedSrc({ embedUrl: 'https://evil.example/x', address: 'Karachi' })).toContain('https://www.google.com/maps?q=Karachi');
    expect(mapEmbedSrc({ embedUrl: 'https://evil.example/x' })).toBeNull();
  });
});

describe('map helpers', () => {
  it('directions need an address', () => {
    expect(mapDirectionsUrl({ embedUrl: EMBED })).toBeNull();
    expect(mapDirectionsUrl({ address: 'Karachi, PK' })).toBe('https://www.google.com/maps/dir/?api=1&destination=Karachi%2C%20PK');
  });

  it('card position falls back to none', () => {
    expect(mapCardPosition({})).toBe('none');
    expect(mapCardPosition({ cardPosition: 'weird' })).toBe('none');
    expect(mapCardPosition({ cardPosition: 'beside-right' })).toBe('beside-right');
  });

  it('an empty card is not drawn', () => {
    expect(mapHasCardContent({})).toBe(false);
    expect(mapHasCardContent({ embedUrl: EMBED, showDirections: true })).toBe(false); // no address, so no directions button
    expect(mapHasCardContent({ phone: '0300' })).toBe(true);
    expect(mapHasCardContent({ address: 'Karachi' })).toBe(true);
  });

  it('mapInt clamps and falls back', () => {
    expect(mapInt(undefined, 420, 150, 1000)).toBe(420);
    expect(mapInt('9999', 420, 150, 1000)).toBe(1000);
    expect(mapInt(10, 420, 150, 1000)).toBe(150);
  });
});
