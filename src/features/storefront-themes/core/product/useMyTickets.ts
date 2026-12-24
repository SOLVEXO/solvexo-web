import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { TokenStorage } from '@/api/services/auth';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { ts } from '@/utils/tStatic';

export interface TicketRow {
  id: string; code: string; seq: number; productName: string; holder: string | null;
  startsAt: string | null; venue: string | null; seat?: string | null; status: 'issued' | 'used' | 'void';
}

/** Headless: loads the signed-in buyer's tickets, draws a QR for each valid one and downloads PDFs. */
export function useMyTickets() {
  const { store } = useStorefront();
  const signedIn = !!TokenStorage.getToken();
  const [rows, setRows] = useState<TicketRow[] | null>(null);
  const [qr, setQr] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    (client.get('/api/tickets/me', { params: { storeId: store.storeId } }) as Promise<TicketRow[]>)
      .then(async (list) => {
        if (cancelled) return;
        setRows(list);
        setLoadFailed(false);
        const entries = await Promise.all(list.filter((r) => r.status === 'issued').map(async (r) => [r.id, await QRCode.toDataURL(r.code, { margin: 1, width: 220 })] as const));
        if (!cancelled) setQr(Object.fromEntries(entries));
      })
      .catch((e: unknown) => { if (cancelled) return; setRows([]); setLoadFailed(true); setError(errorMessage(e, ts('pg.tickets_load_failed', 'Could not load your tickets'))); });
    return () => { cancelled = true; };
  }, [signedIn, store.storeId, tick]);

  const retry = useCallback(() => { setRows(null); setError(null); setLoadFailed(false); setTick((n) => n + 1); }, []);

  /** One PDF with every valid ticket (no id) or with just one. Files must come back as a blob: the client rejects text bodies. */
  const downloadPdf = useCallback(async (id?: string) => {
    setDownloading(id ?? 'all');
    setError(null);
    try {
      const blob = (await client.get('/api/tickets/me/pdf', { params: { storeId: store.storeId, ...(id ? { ticketId: id } : {}) }, responseType: 'blob' })) as Blob;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tickets.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e: unknown) {
      setError(errorMessage(e, ts('pg.tickets_download_failed', 'Could not download your tickets')));
    } finally {
      setDownloading(null);
    }
  }, [store.storeId]);

  return { signedIn, rows, qr, error, loadFailed, retry, downloading, downloadPdf };
}
