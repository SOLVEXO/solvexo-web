import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { createRecentCodes, useCodeScanner } from './useCodeScanner';

describe('createRecentCodes', () => {
  it('reports a code once during the cooldown and again after it', () => {
    let t = 1000;
    const r = createRecentCodes(4000, () => t);
    expect(r.accept('TK-A')).toBe(true);
    expect(r.accept('TK-A')).toBe(false);
    expect(r.accept('TK-B')).toBe(true);
    t += 3999;
    expect(r.accept('TK-A')).toBe(false);
    t += 1;
    expect(r.accept('TK-A')).toBe(true);
  });
});

function Probe({ active, onCode }: { active: boolean; onCode: (c: string) => void }) {
  const { videoRef, error } = useCodeScanner({ active, onCode });
  // eslint-disable-next-line jsx-a11y/media-has-caption -- test probe, no audio
  return <div><video ref={videoRef} data-testid="v" />{error && <p role="alert">{error}</p>}</div>;
}

describe('useCodeScanner', () => {
  afterEach(() => { vi.useRealTimers(); delete (window as unknown as Record<string, unknown>).BarcodeDetector; });

  it('says so when the browser has no detector', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn() }, configurable: true });
    render(<Probe active onCode={() => {}} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot scan/i);
  });

  it('reads codes continuously, once each, and stops the camera when switched off', async () => {
    vi.useFakeTimers();
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] };
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn().mockResolvedValue(stream) }, configurable: true });
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
    const frames = [[{ rawValue: 'TK-1' }], [{ rawValue: 'TK-1' }], [{ rawValue: 'TK-2' }], []];
    (window as unknown as Record<string, unknown>).BarcodeDetector = class { detect = vi.fn(async () => frames.shift() ?? []); };
    const seen: string[] = [];
    const { rerender } = render(<Probe active onCode={(c) => seen.push(c)} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(seen).toEqual(['TK-1', 'TK-2']);
    rerender(<Probe active={false} onCode={(c) => seen.push(c)} />);
    expect(stop).toHaveBeenCalled();
  });
});
