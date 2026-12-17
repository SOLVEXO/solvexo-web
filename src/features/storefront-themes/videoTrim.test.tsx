import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { readTrim, TrimVideo, HERO_TRIM_KEYS } from './videoTrim';

describe('readTrim', () => {
  it('reads seconds and ignores the old progress switch', () => {
    expect(readTrim({ videoStart: 5, videoEnd: 20, showProgress: true })).toEqual({ start: 5, end: 20, progress: false });
  });
  it('ignores nonsense and an end that is not after the start', () => {
    expect(readTrim({ videoStart: -3, videoEnd: 'x' })).toEqual({ start: 0, end: 0, progress: false });
    expect(readTrim({ videoStart: 10, videoEnd: 4 }).end).toBe(0);
    expect(readTrim(undefined)).toEqual({ start: 0, end: 0, progress: false });
  });
  it('uses other key names for hero slides', () => {
    expect(readTrim({ videoStart: 2, videoProgress: true }, HERO_TRIM_KEYS)).toEqual({ start: 2, end: 0, progress: false });
  });
});

describe('TrimVideo', () => {
  it('draws no bar unless asked', () => {
    const { container } = render(<TrimVideo src="https://x/y.mp4" trim={{ start: 0, end: 0, progress: false }} />);
    expect(container.querySelector('[style*="position: absolute"]')).toBeNull();
  });
  it('draws a bar when asked', () => {
    const { container } = render(<TrimVideo src="https://x/y.mp4" trim={{ start: 0, end: 0, progress: true }} />);
    expect(container.querySelector('video')).not.toBeNull();
    expect(container.querySelectorAll('div').length).toBeGreaterThan(1);
  });
});

describe('readBackdrop (background videos)', () => {
  it('repeat and autoplay are on unless turned off; controls are off unless turned on', async () => {
    const { readBackdrop } = await import('./videoTrim');
    expect(readBackdrop({}, 'video')).toEqual({ loop: true, autoplay: true, controls: false, fit: 'cover' });
    expect(readBackdrop({ videoLoop: false, videoAutoplay: false, videoControls: true, videoFit: 'contain' }, 'video')).toEqual({ loop: false, autoplay: false, controls: true, fit: 'contain' });
    expect(readBackdrop({ backgroundVideoLoop: false }, 'backgroundVideo').loop).toBe(false);
  });
});
