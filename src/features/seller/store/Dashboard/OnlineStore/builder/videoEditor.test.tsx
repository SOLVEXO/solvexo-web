import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { useState } from 'react';

afterEach(cleanup);
const uploadMock = vi.fn();
vi.mock('@/hooks/upload/useUpload', () => ({
  useUpload: () => ({ upload: uploadMock, uploading: false, error: '', clearError: () => {} }),
}));

import { ProductVideoField, type ProductVideoValue } from '../../StoreSection/products/ProductVideoField';
import { VideoUploadField } from './SchemaForm';
import { BLOCK_SCHEMAS, SECTION_META_BY_TYPE } from './sectionRegistry';
import sectionFieldsSource from './SectionFields.tsx?raw';

const YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const A = 'https://cdn.example.com/a.mp4';
const B = 'https://cdn.example.com/b.mp4';
const CLOUD = 'https://res.cloudinary.com/demo/video/upload/v1/clip.mp4';

/** Holds the field's value like the product form does and exposes the latest one. */
function Harness({ initial, spy }: { initial: ProductVideoValue; spy: (v: ProductVideoValue) => void }) {
  const [v, setV] = useState(initial);
  return <ProductVideoField value={v} onChange={n => { setV(n); spy(n); }} />;
}
const last = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls[spy.mock.calls.length - 1][0] as ProductVideoValue;

describe('Product form: More videos', () => {
  beforeEach(() => uploadMock.mockReset());

  it('adds extra videos by link, keeps their order, and refuses a duplicate', () => {
    const spy = vi.fn();
    render(<Harness initial={{ videoUrl: YT, videoFirst: false, moreVideos: [] }} spy={spy} />);
    const box = screen.getByLabelText('Another video link');
    fireEvent.change(box, { target: { value: A } });
    fireEvent.click(screen.getByText('Add', { selector: 'button' }));
    fireEvent.change(box, { target: { value: B } });
    fireEvent.click(screen.getByText('Add', { selector: 'button' }));
    expect(last(spy).moreVideos).toEqual([A, B]);
    expect(last(spy).videoUrl).toBe(YT);
    fireEvent.change(box, { target: { value: A } });
    fireEvent.click(screen.getByText('Add', { selector: 'button' }));
    expect(screen.getByRole('alert').textContent).toContain('already added');
    expect(last(spy).moreVideos).toEqual([A, B]);
  });

  it('moves a video up and down and removes one', () => {
    const spy = vi.fn();
    render(<Harness initial={{ videoUrl: YT, videoFirst: false, moreVideos: [A, B] }} spy={spy} />);
    fireEvent.click(screen.getAllByLabelText('Move up')[1]);
    expect(last(spy).moreVideos).toEqual([B, A]);
    fireEvent.click(screen.getAllByLabelText('Move down')[0]);
    expect(last(spy).moreVideos).toEqual([A, B]);
    fireEvent.click(screen.getAllByText('Remove')[1]);
    expect(last(spy).moreVideos).toEqual([B]);
  });

  it('removing the first video promotes the next one', () => {
    const spy = vi.fn();
    render(<Harness initial={{ videoUrl: YT, videoFirst: true, moreVideos: [A, B] }} spy={spy} />);
    fireEvent.click(screen.getAllByText('Remove')[0]);
    expect(last(spy)).toEqual({ videoUrl: A, videoFirst: false, moreVideos: [B] });
  });

  it('stops offering the add controls at 5 extra videos', () => {
    const five = Array.from({ length: 5 }, (_, i) => `https://cdn.example.com/${i}.mp4`);
    render(<Harness initial={{ videoUrl: YT, videoFirst: false, moreVideos: five }} spy={vi.fn()} />);
    expect(screen.getByText('(5/5)')).toBeTruthy();
    expect(screen.queryByLabelText('Another video link')).toBeNull();
  });

  it('rejects a link that is not https and a file that is not a video', () => {
    const spy = vi.fn();
    render(<Harness initial={{ videoUrl: YT, videoFirst: false, moreVideos: [] }} spy={spy} />);
    fireEvent.change(screen.getByLabelText('Another video link'), { target: { value: 'ftp://x.com/a.mp4' } });
    fireEvent.click(screen.getByText('Add', { selector: 'button' }));
    expect(screen.getByRole('alert').textContent).toContain('https://');
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('Upload another product video'), { target: { files: [file] } });
    expect(screen.getByRole('alert').textContent).toContain('MP4, WebM or MOV');
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it('an uploaded file is added to the list', async () => {
    uploadMock.mockResolvedValue({ url: CLOUD });
    const spy = vi.fn();
    render(<Harness initial={{ videoUrl: YT, videoFirst: false, moreVideos: [] }} spy={spy} />);
    const file = new File(['x'], 'a.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByLabelText('Upload another product video'), { target: { files: [file] } });
    await waitFor(() => expect(last(spy).moreVideos).toEqual([CLOUD]));
  });
});

describe('Editor video field with a pasted link (hero slide, background video)', () => {
  it('saves a pasted link when the box loses focus, not on every keystroke', () => {
    const onChange = vi.fn();
    render(<VideoUploadField value="" onChange={onChange} storeId="" allowLink />);
    const box = screen.getByLabelText('Video link');
    fireEvent.change(box, { target: { value: 'https://cdn.example.com/hero.mp4' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(box);
    expect(onChange).toHaveBeenCalledWith('https://cdn.example.com/hero.mp4');
  });
  it('an uploaded file shows its player and a Remove button instead of the link box', () => {
    const onChange = vi.fn();
    const { container } = render(<VideoUploadField value={CLOUD} onChange={onChange} storeId="" allowLink />);
    expect(container.querySelector('video')?.getAttribute('src')).toBe(CLOUD);
    expect(screen.queryByLabelText('Video link')).toBeNull();
    fireEvent.click(screen.getByText('Remove video'));
    expect(onChange).toHaveBeenCalledWith('');
  });
  it('without allowLink there is no link box (Video section keeps its own URL field)', () => {
    render(<VideoUploadField value="" onChange={vi.fn()} storeId="" />);
    expect(screen.queryByLabelText('Video link')).toBeNull();
  });
});

describe('Registry: where the seller can add video', () => {
  const field = (list: { key: string }[], key: string) => list.find(f => f.key === key) as Record<string, unknown> | undefined;
  it('hero slides: background video + a different video on phones, both with upload or link', () => {
    expect(field(BLOCK_SCHEMAS.hero_slide, 'videoUrl')).toMatchObject({ kind: 'video', allowLink: true });
    expect(field(BLOCK_SCHEMAS.hero_slide, 'mobileVideoUrl')).toMatchObject({ kind: 'video', allowLink: true });
    const phone = field(BLOCK_SCHEMAS.hero_slide, 'mobileVideoUrl') as { showIf: (s: Record<string, unknown>) => boolean };
    expect(phone.showIf({})).toBe(false);
    expect(phone.showIf({ videoUrl: A })).toBe(true);
  });
  it('any section can have a background video by upload or link', () => {
    expect(sectionFieldsSource).toMatch(/key: 'backgroundVideoUrl', kind: 'video', allowLink: true/);
  });
  it('blog posts and Rich Text sections can hold a video block', () => {
    expect(SECTION_META_BY_TYPE.rich_text.allowedBlockTypes).toContain('video');
    expect(field(BLOCK_SCHEMAS.video, 'videoFileUrl')).toMatchObject({ kind: 'video' });
    expect(field(BLOCK_SCHEMAS.video, 'caption')).toBeTruthy();
  });
  it('Free Layout items can be a video, and only show the video fields for that type', () => {
    const kind = field(BLOCK_SCHEMAS.layout_item, 'kind') as { options: { value: string }[] };
    expect(kind.options.map(o => o.value)).toContain('video');
    const url = field(BLOCK_SCHEMAS.layout_item, 'videoUrl') as { showIf: (s: Record<string, unknown>) => boolean };
    expect(url.showIf({ kind: 'video' })).toBe(true);
    expect(url.showIf({ kind: 'text' })).toBe(false);
  });
  it('the Video section offers width, cover, ratio, corners, autoplay, loop and caption', () => {
    const keys = SECTION_META_BY_TYPE.video.settingsSchema.map(f => f.key);
    for (const k of ['videoUrl', 'videoFileUrl', 'coverImageUrl', 'width', 'aspectRatio', 'corners', 'fit', 'autoplay', 'loop', 'showControls', 'caption']) expect(keys).toContain(k);
  });
});
