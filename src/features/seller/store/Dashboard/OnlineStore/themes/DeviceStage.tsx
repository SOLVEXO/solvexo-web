import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type Device = 'desktop' | 'tablet' | 'mobile';
const DEVICE_PX: Record<Device, number> = { desktop: 1440, tablet: 768, mobile: 390 };

/** Frame for the live preview. The storefront inside is laid out at a real device width
 *  (desktop = at least 1440px, like a normal monitor) and scaled down to fit the panel,
 *  so the preview breaks and wraps exactly like the real website on that device
 *  instead of like the (narrow) editor panel. */
export function DeviceStage({ device, background, children }: { device: Device; background: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const measured = size.w > 0 && size.h > 0;
  const virtualW = device === 'desktop' ? Math.max(DEVICE_PX.desktop, measured ? size.w : 0) : DEVICE_PX[device];
  const scale = measured ? Math.min(1, size.w / virtualW) : 1;
  return (
    <div ref={ref} className="h-full w-full flex justify-center">
      <div style={{ width: measured ? virtualW * scale : '100%', height: '100%', overflow: 'hidden', background, boxShadow: device !== 'desktop' ? '0 0 0 1px #E4DFD3' : undefined }}>
        <div style={measured ? { width: virtualW, height: size.h / scale, transform: `scale(${scale})`, transformOrigin: 'top left' } : { width: '100%', height: '100%' }}>
          {children}
        </div>
      </div>
    </div>
  );
}
