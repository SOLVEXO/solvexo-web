import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { Button, Card, CopyIconButton } from '@/components/comman/ui';
import { getStoreLiveUrl } from '@/utils/storefrontUrl';

/** The places a seller usually pastes their store link, with the label each one gets in Growth > Attribution. */
export const SHARE_PLACES = [
  { id: 'whatsapp', label: 'WhatsApp', hint: 'Status, groups and chats' },
  { id: 'instagram', label: 'Instagram', hint: 'The link in your bio' },
  { id: 'facebook', label: 'Facebook', hint: 'Page, posts and groups' },
  { id: 'tiktok', label: 'TikTok', hint: 'The link in your bio' },
] as const;
export type SharePlaceId = (typeof SHARE_PLACES)[number]['id'];

/** The store address with utm tags, so Growth > Attribution can show how many visits and sales each place brought.
 *  Any query the address already has is kept. */
export function taggedLink(base: string, source: SharePlaceId | 'qr'): string {
  if (!base) return '';
  const u = new URL(base);
  u.searchParams.set('utm_source', source);
  u.searchParams.set('utm_medium', source === 'qr' ? 'offline' : 'social');
  return u.toString();
}

export function whatsappShareUrl(link: string, storeName: string): string {
  const text = `${storeName ? `${storeName}: ` : ''}${link}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Share tools that need no new page: tagged links for each place, a WhatsApp share button and a QR code for print. */
export function ShareStoreCard() {
  const { store } = useStoreWorkspace();
  const base = store ? getStoreLiveUrl(store as Parameters<typeof getStoreLiveUrl>[0]) : '';
  const [qr, setQr] = useState<string | null>(null);
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (!base) return;
    let cancelled = false;
    QRCode.toDataURL(taggedLink(base, 'qr'), { margin: 1, width: 240, color: { dark: '#141413', light: '#ffffff' } })
      .then(url => { if (!cancelled) { setQr(url); setQrFailed(false); } })
      .catch(() => { if (!cancelled) setQrFailed(true); });
    return () => { cancelled = true; };
  }, [base]);

  if (!base) return null;
  const name = (store as { name?: string } | null)?.name ?? '';

  return (
    <Card padding="md">
      <h3 className="m-0 text-[14px] font-semibold text-carbon">Share your store</h3>
      <p className="m-0 mt-1 text-[12.5px] text-slate">Use a different link for each place. Growth → Attribution then shows how many visits and sales each one brought (visitors who decline cookies are not counted).</p>
      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {SHARE_PLACES.map(p => {
            const link = taggedLink(base, p.id);
            return (
              <li key={p.id} className="flex flex-col gap-0.5">
                <span className="text-[12.5px] font-semibold text-carbon">{p.label} <span className="font-normal text-slate">· {p.hint}</span></span>
                <span className="flex items-center gap-2 break-all font-mono text-[11.5px] text-carbon">
                  {link}
                  <CopyIconButton value={link} />
                  {p.id === 'whatsapp' && (
                    <a
                      href={whatsappShareUrl(link, name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded-lg border border-bone bg-cream px-2.5 py-[5px] font-sans text-[11px] font-semibold text-charcoal no-underline hover:border-brand-orange/40"
                    >
                      Send on WhatsApp
                    </a>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col items-center gap-2">
          {qr ? <img src={qr} alt={`QR code that opens ${name || 'your store'}`} width={140} height={140} className="rounded-lg border border-bone" /> : (
            <div className="flex h-[140px] w-[140px] items-center justify-center rounded-lg border border-dashed border-bone p-2 text-center text-[11.5px] text-slate">
              {qrFailed ? 'Could not make the QR code' : 'Making QR code…'}
            </div>
          )}
          {qr && (
            <a href={qr} download={`${(store as { slug?: string } | null)?.slug || 'store'}-qr.png`} className="no-underline">
              <Button size="xs" variant="outline" icon={<Download size={11} />}>Download QR</Button>
            </a>
          )}
          <span className="max-w-[160px] text-center text-[11px] text-slate">For flyers, packaging and your shop counter</span>
        </div>
      </div>
    </Card>
  );
}
