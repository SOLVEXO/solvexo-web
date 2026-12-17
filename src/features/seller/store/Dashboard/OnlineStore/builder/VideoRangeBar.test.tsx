import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { VideoRangeBar, fmtTime } from './VideoRangeBar';

describe('VideoRangeBar', () => {
  it('formats seconds as m:ss', () => {
    expect(fmtTime(0)).toBe('0:00');
    expect(fmtTime(75)).toBe('1:15');
  });
  it('shows number boxes for a YouTube link and reports a change', () => {
    const onChange = vi.fn();
    render(<VideoRangeBar url="https://youtu.be/dQw4w9WgXcQ" start={0} end={0} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Start at (seconds)'), { target: { value: '12' } });
    expect(onChange).toHaveBeenCalledWith({ start: 12, end: 0 });
  });
  it('shows the two-handle bar once the file length is known, and the right handle at the end means "till the end"', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<VideoRangeBar url="https://cdn.example.com/a.mp4" start={0} end={0} onChange={onChange} />);
    const video = container.querySelector('video') as HTMLVideoElement;
    Object.defineProperty(video, 'duration', { value: 60, configurable: true });
    fireEvent.loadedMetadata(video);
    fireEvent.change(screen.getByLabelText('Start of the video'), { target: { value: '6' } });
    expect(onChange).toHaveBeenLastCalledWith({ start: 6, end: 0 });
    fireEvent.change(screen.getByLabelText('Stop of the video'), { target: { value: '12' } });
    expect(onChange).toHaveBeenLastCalledWith({ start: 0, end: 12 });
    rerender(<VideoRangeBar url="https://cdn.example.com/a.mp4" start={0} end={12} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Stop of the video'), { target: { value: '60' } });
    expect(onChange).toHaveBeenLastCalledWith({ start: 0, end: 0 });
  });
});
