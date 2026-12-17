import { describe, expect, it } from 'vitest';
import { parseProductVideo, productVideoPlayProps, splitVideoTrim, withVideoTrim } from './productVideo';

describe('parseProductVideo', () => {
  it('reads YouTube watch, short and shorts links', () => {
    for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ']) {
      const p = parseProductVideo(url);
      expect(p?.kind).toBe('youtube');
      expect(p?.src).toContain('/embed/dQw4w9WgXcQ');
      expect(p?.poster).toContain('dQw4w9WgXcQ');
    }
  });

  it('reads a Vimeo link', () => {
    const p = parseProductVideo('https://vimeo.com/123456789');
    expect(p).toEqual({ kind: 'vimeo', src: 'https://player.vimeo.com/video/123456789', poster: 'https://vumbnail.com/123456789.jpg', trim: { start: 0, end: 0, progress: false } });
  });

  it('reads an uploaded Cloudinary video and derives a still frame', () => {
    const p = parseProductVideo('https://res.cloudinary.com/demo/video/upload/v1/clip.mp4');
    expect(p?.kind).toBe('file');
    expect(p?.poster).toBe('https://res.cloudinary.com/demo/video/upload/v1/clip.jpg');
  });

  it('rejects empty, non-https, image and local addresses', () => {
    expect(parseProductVideo('')).toBeNull();
    expect(parseProductVideo('http://youtu.be/dQw4w9WgXcQ')).toBeNull();
    expect(parseProductVideo('https://res.cloudinary.com/demo/image/upload/v1/pic.jpg')).toBeNull();
    expect(parseProductVideo('https://localhost/video.mp4')).toBeNull();
    expect(parseProductVideo('https://127.0.0.1/v.mp4')).toBeNull();
  });

  it('accepts any other https link: a file link plays, a page link opens in a new tab', () => {
    expect(parseProductVideo('https://cdn.example.com/clips/a.mp4?x=1')?.kind).toBe('file');
    expect(parseProductVideo('https://www.tiktok.com/@shop/video/123')?.kind).toBe('link');
  });
});

describe('product video play range', () => {
  it('stores the range inside the link and reads it back', () => {
    const link = withVideoTrim('https://res.cloudinary.com/demo/video/upload/v1/clip.mp4', { start: 30, end: 90, progress: true });
    expect(link).toBe('https://res.cloudinary.com/demo/video/upload/v1/clip.mp4#sxv=30,90,0');
    const p = parseProductVideo(link);
    expect(p?.trim).toEqual({ start: 30, end: 90, progress: false });
    expect(p?.src).toBe('https://res.cloudinary.com/demo/video/upload/v1/clip.mp4#t=30');
    expect(splitVideoTrim(link).url).toBe('https://res.cloudinary.com/demo/video/upload/v1/clip.mp4');
  });
  it('an empty range removes it and replaces an old one', () => {
    const base = 'https://cdn.example.com/a.mp4';
    expect(withVideoTrim(withVideoTrim(base, { start: 5, end: 0, progress: false }), { start: 0, end: 0, progress: false })).toBe(base);
    expect(withVideoTrim(`${base}#sxv=5,,0`, { start: 7, end: 0, progress: false })).toBe(`${base}#sxv=7,,0`);
  });
  it('an end that is not after the start is dropped', () => {
    expect(splitVideoTrim('https://x.com/a.mp4#sxv=50,20,0').trim.end).toBe(0);
  });
  it('YouTube gets start and end, Vimeo only the start, a plain link is unchanged', () => {
    const yt = parseProductVideo('https://youtu.be/dQw4w9WgXcQ#sxv=10,40,0');
    expect(yt?.src).toContain('&start=10&end=40');
    const vm = parseProductVideo('https://vimeo.com/123456789#sxv=12,,0');
    expect(vm?.src).toBe('https://player.vimeo.com/video/123456789#t=12s');
    expect(parseProductVideo('https://cdn.example.com/a.mp4')?.src).toBe('https://cdn.example.com/a.mp4');
  });
  it('does not add a range to a link that has its own # part', () => {
    expect(withVideoTrim('https://x.com/a.mp4#t=5', { start: 9, end: 0, progress: false })).toBe('https://x.com/a.mp4#t=5');
  });
});

describe('product video player choices', () => {
  const base = 'https://res.cloudinary.com/demo/video/upload/v1/clip.mp4';
  it('are saved in the link and read back', () => {
    const link = withVideoTrim(base, { start: 0, end: 0, progress: false, autoplay: true, loop: true, hideControls: true, fill: true });
    expect(link).toBe(`${base}#sxv=,,0,lanf`);
    expect(splitVideoTrim(link).trim).toMatchObject({ autoplay: true, loop: true, hideControls: true, fill: true });
    expect(splitVideoTrim(link).url).toBe(base);
  });
  it('a link with no choices stays plain and keeps the old defaults', () => {
    expect(withVideoTrim(base, { start: 0, end: 0, progress: false })).toBe(base);
    const { props, fitClass } = productVideoPlayProps(splitVideoTrim(base).trim);
    expect(props).toEqual({ controls: true, autoPlay: false, muted: false, loop: false });
    expect(fitClass).toBe('object-contain');
  });
  it('autoplay is always muted; fill crops', () => {
    const t = splitVideoTrim(`${base}#sxv=10,,0,af`).trim;
    expect(t.start).toBe(10);
    expect(productVideoPlayProps(t).props).toMatchObject({ autoPlay: true, muted: true });
    expect(productVideoPlayProps(t).fitClass).toBe('object-cover');
  });
  it('YouTube and Vimeo get the matching player options', () => {
    const yt = parseProductVideo('https://youtu.be/dQw4w9WgXcQ#sxv=,,0,lan');
    expect(yt?.src).toContain('&controls=0');
    expect(yt?.src).toContain('&loop=1&playlist=dQw4w9WgXcQ');
    expect(yt?.src).toContain('&autoplay=1&mute=1');
    expect(parseProductVideo('https://vimeo.com/123456789#sxv=,,0,la')?.src).toBe('https://player.vimeo.com/video/123456789?loop=1&autoplay=1&muted=1');
  });
});
