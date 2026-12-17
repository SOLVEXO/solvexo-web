import { useCallback, useEffect, useRef, useState, type CSSProperties, type VideoHTMLAttributes } from 'react';

/** Play range + progress bar of a video, shared by every place a seller can put a video (Video section, blog/rich text video,
 *  Free Layout item, hero slides, section background, popups). The seller types seconds; nothing set = the whole video.
 *  Uploaded / direct files get the full feature (start, end, loop inside the range, progress bar). YouTube / Vimeo get start
 *  (and end for YouTube) through the player's own link options; a custom progress bar cannot be drawn over those players. */

export interface VideoTrim { start: number; end: number; progress: boolean }

function secs(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : 0;
  return Number.isFinite(n) && n > 0 && n <= 86400 ? n : 0;
}

/** Reads `<prefix>Start`, `<prefix>End`, and the progress switch from a settings object (defaults: videoStart / videoEnd / showProgress). */
export function readTrim(s: Record<string, unknown> | undefined, keys: { start: string; end: string; progress: string } = { start: 'videoStart', end: 'videoEnd', progress: 'showProgress' }): VideoTrim {
  if (!s) return { start: 0, end: 0, progress: false };
  const start = secs(s[keys.start]);
  let end = secs(s[keys.end]);
  if (end && end <= start) end = 0;
  void keys.progress; // the progress bar option was removed from the editors; an older saved value is ignored
  return { start, end, progress: false };
}

/** Look options of a BACKGROUND video (hero slide: prefix 'video', section background: prefix 'backgroundVideo'): repeat and
 *  play-by-itself are on unless the seller turned them off, controls are off unless turned on, fit fills the box unless "whole video". */
export function readBackdrop(s: Record<string, unknown> | undefined, prefix: string): { loop: boolean; autoplay: boolean; controls: boolean; fit: 'cover' | 'contain' } {
  return {
    loop: s?.[`${prefix}Loop`] !== false,
    autoplay: s?.[`${prefix}Autoplay`] !== false,
    controls: s?.[`${prefix}Controls`] === true,
    fit: s?.[`${prefix}Fit`] === 'contain' ? 'contain' : 'cover',
  };
}

export const HERO_TRIM_KEYS = { start: 'videoStart', end: 'videoEnd', progress: 'videoProgress' };
export const BG_TRIM_KEYS = { start: 'backgroundVideoStart', end: 'backgroundVideoEnd', progress: 'backgroundVideoProgress' };

/** Whole seconds for an embed link option. */
export const whole = (n: number) => Math.floor(n);

type Props = Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src' | 'loop'> & {
  src: string;
  trim: VideoTrim;
  loop?: boolean;
  /** Pause / play from outside (hero slides only play while visible). */
  active?: boolean;
  /** Draw the progress bar even when the video has no start/end. */
  barClassName?: string;
  /** Classes of the wrapper that holds video + bar (only used when the bar is on). Must make it `relative` or `absolute`. */
  wrapperClassName?: string;
};

/** A <video> that honours start / end / loop-inside-range and can show a thin progress bar (click to seek when it has controls). */
export function TrimVideo({ src, trim, loop, active, barClassName, wrapperClassName, className, style, controls, autoPlay, ...rest }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ratio, setRatio] = useState(0);
  const { start, end, progress } = trim;
  const trimmed = start > 0 || end > 0;

  const rangeEnd = useCallback((v: HTMLVideoElement) => (end > 0 ? Math.min(end, v.duration || end) : v.duration || 0), [end]);

  const onMeta = () => {
    const v = ref.current;
    if (v && start > 0 && v.currentTime < start) v.currentTime = start;
  };
  const onTime = () => {
    const v = ref.current;
    if (!v) return;
    const to = rangeEnd(v);
    if (to && v.currentTime >= to - 0.05 && trimmed) {
      if (loop) { v.currentTime = start; void v.play()?.catch?.(() => undefined); }
      else { v.pause(); v.currentTime = start; }
    } else if (v.currentTime < start) v.currentTime = start;
    const span = to - start;
    if (progress && span > 0) setRatio(Math.min(1, Math.max(0, (v.currentTime - start) / span)));
  };
  const onEnded = () => {
    const v = ref.current;
    if (!v) return;
    if (loop) { v.currentTime = start; void v.play()?.catch?.(() => undefined); }
  };

  useEffect(() => {
    const v = ref.current;
    if (!v || active === undefined) return;
    if (active) { void v.play()?.catch?.(() => undefined); } else v.pause();
  }, [active]);

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = ref.current;
    if (!v || !controls) return;
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    v.currentTime = start + f * (rangeEnd(v) - start);
  };

  const bar = progress ? (
    <div
      onClick={seek}
      className={barClassName}
      style={{ position: 'absolute', left: 0, right: 0, bottom: controls ? 44 : 0, height: controls ? 6 : 4, background: 'rgba(255,255,255,.35)', cursor: controls ? 'pointer' : 'default', zIndex: 2, pointerEvents: controls ? 'auto' : 'none' }}
      role={controls ? 'progressbar' : undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
    >
      <div style={{ width: `${ratio * 100}%`, height: '100%', background: 'var(--sx-video-bar, #fff)', transition: 'width .25s linear' } as CSSProperties} />
    </div>
  ) : null;

  const video = (
    <video
      {...rest}
      ref={ref}
      src={src}
      controls={controls}
      autoPlay={autoPlay}
      loop={loop && !trimmed}
      onLoadedMetadata={onMeta}
      onTimeUpdate={onTime}
      onEnded={onEnded}
      className={className}
      style={style}
    />
  );
  if (!progress) return video;
  // The bar needs a positioned parent; the video keeps its own size classes inside it.
  return (
    <div className={wrapperClassName} style={wrapperClassName ? undefined : { position: 'relative', width: '100%', height: '100%' }}>
      {video}
      {bar}
    </div>
  );
}
