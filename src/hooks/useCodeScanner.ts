import { useEffect, useRef, useState } from 'react';

interface DetectorLike { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }
type DetectorCtor = new (opts?: { formats?: string[] }) => DetectorLike;

/** The browser's built-in shape detector (Chrome / Edge / Android). Not in the TS DOM lib yet. */
export const getDetectorCtor = (): DetectorCtor | null =>
  (typeof window !== 'undefined' && (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector) || null;

export const cameraScanSupported = (): boolean =>
  !!getDetectorCtor() && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

/** Remembers codes seen a moment ago so a camera that sees the same ticket on 5 frames reports it once. */
export function createRecentCodes(cooldownMs: number, now: () => number = Date.now) {
  const seen = new Map<string, number>();
  return {
    /** true = this code is new (or its cooldown ended) and should be handled. */
    accept(code: string): boolean {
      const t = now();
      for (const [k, at] of seen) if (t - at >= cooldownMs) seen.delete(k);
      if (seen.has(code)) return false;
      seen.set(code, t);
      return true;
    },
  };
}

/**
 * Keeps the camera open and reports every NEW code it reads (continuous scanning, for a door queue).
 * Attach `videoRef` to a <video playsInline muted>. The camera stops when `active` turns false or on unmount.
 */
const DEFAULT_FORMATS = ['code_128', 'qr_code'];

export function useCodeScanner(opts: { active: boolean; onCode: (code: string) => void; formats?: string[]; cooldownMs?: number }) {
  const { active, formats = DEFAULT_FORMATS, cooldownMs = 4000 } = opts;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onCodeRef = useRef(opts.onCode);
  useEffect(() => { onCodeRef.current = opts.onCode; });
  const [openError, setOpenError] = useState('');
  const unsupported = active && !cameraScanSupported();
  const formatKey = formats.join(',');

  useEffect(() => {
    if (!active) return;
    const Detector = getDetectorCtor();
    if (!Detector || !navigator.mediaDevices?.getUserMedia) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let stream: MediaStream | null = null;
    const recent = createRecentCodes(cooldownMs);
    let reading = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new Detector({ formats: formatKey.split(',') });
        timer = setInterval(async () => {
          if (reading) return;
          reading = true;
          try {
            const found = await detector.detect(video);
            const raw = found[0]?.rawValue?.trim();
            if (raw && recent.accept(raw)) onCodeRef.current(raw);
          } catch { /* an unreadable frame is skipped */ } finally { reading = false; }
        }, 350);
      } catch {
        if (!cancelled) setOpenError('Could not open the camera. Allow camera access, or type the code instead.');
      }
    })();
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, cooldownMs, formatKey]);

  const error = unsupported ? 'This browser cannot scan with the camera. Type the code instead.' : active ? openError : '';
  return { videoRef, error };
}
