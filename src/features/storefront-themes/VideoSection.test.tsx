import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VideoBody, resolveVideo, videoEmbedUrl } from './VideoSection';
import { HeroSlideVideo, slideHasVideo } from './HeroSlideVideo';
import { isDirectVideo } from './VideoEmbed';

const YT = 'https://youtu.be/dQw4w9WgXcQ?si=abc';
const MP4 = 'https://cdn.example.com/clip.mp4';
const CLOUD = 'https://res.cloudinary.com/demo/video/upload/v1/clip.mp4';
const body = (settings: Record<string, unknown>) => render(<VideoBody settings={settings} radius={16} background="#000" captionColor="#999" />);

describe('video links', () => {
  it('YouTube and Vimeo become players; a web page is not a video', () => {
    expect(videoEmbedUrl(YT)?.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(videoEmbedUrl('https://vimeo.com/123456789')?.src).toBe('https://player.vimeo.com/video/123456789');
    expect(videoEmbedUrl('https://pixabay.com/videos/animal-123/')).toBeNull();
    expect(isDirectVideo('https://pixabay.com/videos/animal-123/')).toBe(false);
    expect(isDirectVideo(MP4)).toBe(true);
    expect(isDirectVideo(`${MP4}?x=1#t=2`)).toBe(true);
    expect(isDirectVideo(CLOUD)).toBe(true);
    expect(isDirectVideo('http://cdn.example.com/clip.mp4')).toBe(false);
  });
  it('an uploaded file wins over a pasted link', () => {
    const r = resolveVideo({ videoUrl: YT, videoFileUrl: CLOUD });
    expect(r.file).toBe(CLOUD);
    expect(r.embed).toBeNull();
  });
});

describe('VideoBody (Video section / blog / Free Layout)', () => {
  it('embeds YouTube with a referrer policy so the player loads', () => {
    const { container } = body({ videoUrl: YT });
    const f = container.querySelector('iframe');
    expect(f?.getAttribute('src')).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(f?.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
  });
  it('a cover image shows first and the player loads only after a click', () => {
    const { container } = body({ videoUrl: YT, coverImageUrl: 'https://x.com/cover.jpg' });
    expect(container.querySelector('iframe')).toBeNull();
    fireEvent.click(screen.getByRole('button'));
    const f = container.querySelector('iframe');
    expect(f?.getAttribute('src')).toContain('autoplay=1');
  });
  it('autoplay + loop + hidden controls reach the YouTube player', () => {
    const { container } = body({ videoUrl: YT, autoplay: true, loop: true, showControls: false });
    const src = container.querySelector('iframe')?.getAttribute('src') ?? '';
    expect(src).toContain('autoplay=1');
    expect(src).toContain('mute=1');
    expect(src).toContain('loop=1');
    expect(src).toContain('playlist=dQw4w9WgXcQ');
    expect(src).toContain('controls=0');
  });
  it('an uploaded file plays as a muted looping video with a first-frame fragment', () => {
    const { container } = body({ videoFileUrl: CLOUD, autoplay: true, loop: true, coverImageUrl: 'https://x.com/c.jpg' });
    const v = container.querySelector('video') as HTMLVideoElement;
    expect(v.getAttribute('src')).toBe(`${CLOUD}#t=0.1`);
    expect(v.muted).toBe(true);
    expect(v.loop).toBe(true);
    expect(v.getAttribute('poster')).toBe('https://x.com/c.jpg');
  });
  it('player controls are on by default and can be turned off', () => {
    expect((body({ videoFileUrl: CLOUD }).container.querySelector('video') as HTMLVideoElement).controls).toBe(true);
    expect((body({ videoFileUrl: CLOUD, showControls: false }).container.querySelector('video') as HTMLVideoElement).controls).toBe(false);
  });
  it('width: standard 960, narrow 720, wide 1200, full none; a full-width section also lifts it', () => {
    const maxW = (s: Record<string, unknown>) => (body(s).container.querySelector('figure > div') as HTMLElement).style.maxWidth;
    expect(maxW({ videoUrl: YT })).toBe('960px');
    expect(maxW({ videoUrl: YT, width: 'narrow' })).toBe('720px');
    expect(maxW({ videoUrl: YT, width: 'wide' })).toBe('1200px');
    expect(maxW({ videoUrl: YT, width: 'full' })).toBe('');
    expect(maxW({ videoUrl: YT, fullWidth: true })).toBe('');
  });
  it('portrait video never fills a desktop screen', () => {
    const el = body({ videoUrl: YT, width: 'full', aspectRatio: '9:16' }).container.querySelector('figure > div') as HTMLElement;
    expect(el.style.maxWidth).toBe('420px');
    expect(el.style.aspectRatio).toContain('9 / 16');
  });
  it('corners: seller choice wins, theme radius is the default, a full-width video is square unless chosen', () => {
    const radius = (s: Record<string, unknown>) => (body(s).container.querySelector('figure > div') as HTMLElement).style.borderRadius;
    expect(radius({ videoUrl: YT })).toBe('16px');
    expect(radius({ videoUrl: YT, corners: 'none' })).toBe('0px');
    expect(radius({ videoUrl: YT, corners: 'large' })).toBe('28px');
    expect(radius({ videoUrl: YT, width: 'full' })).toBe('0px');
  });
  it('shows a caption under the video and nothing at all for an unplayable link', () => {
    expect(body({ videoUrl: YT, caption: 'How it is made' }).container.textContent).toContain('How it is made');
    expect(body({ videoUrl: 'https://pixabay.com/videos/animal-123/' }).container.innerHTML).toBe('');
    expect(body({}).container.innerHTML).toBe('');
  });
});

describe('HeroSlideVideo (hero slide background video)', () => {
  const vids = (c: HTMLElement) => Array.from(c.querySelectorAll('video'));
  it('no video, no output', () => {
    expect(slideHasVideo({})).toBe(false);
    expect(slideHasVideo({ videoUrl: 'https://pixabay.com/videos/x/' })).toBe(false);
    expect(render(<HeroSlideVideo settings={{ imageUrl: 'https://x.com/a.jpg' }} active />).container.innerHTML).toBe('');
  });
  it('one video is used on every screen and keeps the slide image as its poster', () => {
    const { container } = render(<HeroSlideVideo settings={{ videoUrl: MP4, imageUrl: 'https://x.com/a.jpg' }} active />);
    const [v] = vids(container);
    expect(vids(container)).toHaveLength(1);
    expect(v.getAttribute('poster')).toBe('https://x.com/a.jpg');
    expect(v.muted).toBe(true);
    expect(v.loop).toBe(true);
    expect(v.className).not.toContain('hidden');
  });
  it('a separate phone video replaces the desktop one on small screens', () => {
    const { container } = render(<HeroSlideVideo settings={{ videoUrl: MP4, mobileVideoUrl: CLOUD }} active />);
    const [d, p] = vids(container);
    expect(d.className).toContain('hidden md:block');
    expect(p.className).toContain('md:hidden');
  });
  it('a slide that is not on screen does not autoplay', () => {
    const { container } = render(<HeroSlideVideo settings={{ videoUrl: MP4 }} active={false} />);
    expect((vids(container)[0] as HTMLVideoElement).autoplay).toBe(false);
  });
  it('a video-only slide with no picture reserves space so it is not collapsed', () => {
    const { container } = render(<HeroSlideVideo settings={{ videoUrl: MP4 }} active reserveSpace />);
    expect(container.querySelector('div[aria-hidden]')).not.toBeNull();
  });
});

describe('hero slide: links without a .mp4 ending', () => {
  it('tries a storage link with no file ending, but not a web page or a picture', () => {
    expect(slideHasVideo({ videoUrl: 'https://files.example.com/v/abc123' })).toBe(true);
    expect(slideHasVideo({ videoUrl: 'https://files.example.com/page.html' })).toBe(false);
    expect(slideHasVideo({ videoUrl: 'https://files.example.com/a.jpg' })).toBe(false);
    expect(slideHasVideo({ videoUrl: 'https://youtu.be/dQw4w9WgXcQ' })).toBe(false);
  });
});
