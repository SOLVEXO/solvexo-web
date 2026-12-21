import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import client from '@/api/client';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { TokenStorage } from '@/api/services/auth';

interface Row { id: string; code: string; seq: number; productName: string; holder: string | null; startsAt: string | null; venue: string | null; seat?: string | null; status: 'issued' | 'used' | 'void' }

/** Theme-neutral "My tickets" page (route key `tickets`): one card per ticket with a QR code the door staff scan. */
export function DefaultTicketsPage() {
  const { store } = useStorefront();
  const signedIn = !!TokenStorage.getToken();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [qr, setQr] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  /** One PDF with every valid ticket (id = undefined) or with just one. Files must come back as a blob: the client rejects text bodies. */
  async function downloadPdf(id?: string) {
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
      setError(errorMessage(e, 'Could not download your tickets'));
    } finally {
      setDownloading(null);
    }
  }

  useEffect(() => {
    if (!signedIn) return;
    (client.get('/api/tickets/me', { params: { storeId: store.storeId } }) as Promise<Row[]>)
      .then(async (list) => {
        setRows(list);
        const entries = await Promise.all(list.filter((r) => r.status === 'issued').map(async (r) => [r.id, await QRCode.toDataURL(r.code, { margin: 1, width: 220 })] as const));
        setQr(Object.fromEntries(entries));
      })
      .catch((e: unknown) => { setRows([]); setError(errorMessage(e, 'Could not load your tickets')); });
  }, [signedIn, store.storeId]);

  const when = (d: string | null) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' }) : null);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <meta name="robots" content="noindex" />
      <h1 className="text-2xl font-semibold mb-6">My tickets</h1>
      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
      {!signedIn && <p className="text-sm"><Link to="/login" className="underline">Sign in</Link> to see your tickets.</p>}
      {signedIn && rows === null && <p aria-busy="true" className="text-sm opacity-70">Loading...</p>}
      {rows?.length === 0 && !error && <p className="text-sm opacity-70">You have no tickets yet.</p>}
      {rows?.some((r) => r.status !== 'void') && (
        <button type="button" onClick={() => void downloadPdf()} disabled={downloading !== null} className="mb-4 rounded-lg border border-current/30 px-3 py-2 text-sm font-medium disabled:opacity-50 cursor-pointer">
          {downloading === 'all' ? 'Preparing PDF...' : 'Download all as PDF'}
        </button>
      )}
      <ul className="flex flex-col gap-4">
        {rows?.map((r) => (
          <li key={r.id} className="rounded-xl border border-current/20 p-4 text-sm flex flex-col sm:flex-row gap-4 items-center">
            <div className="flex-1 min-w-0 w-full">
              <p className="m-0 text-base font-semibold">{r.productName}</p>
              {when(r.startsAt) && <p className="m-0 mt-1 opacity-80">{when(r.startsAt)}</p>}
              {r.venue && <p className="m-0 opacity-80">{r.venue}</p>}
              {r.seat && <p className="m-0 font-medium">{r.seat}</p>}
              <p className="m-0 mt-2 opacity-70">{r.holder ? `${r.holder} · ` : ''}Ticket {r.seq}</p>
              <code className="mt-1 block font-mono select-all">{r.code}</code>
              <p className={`m-0 mt-2 font-medium ${r.status === 'issued' ? '' : 'opacity-70'}`}>{r.status === 'issued' ? 'Valid' : r.status === 'used' ? 'Already used' : 'Cancelled (refunded)'}</p>
              {r.status === 'issued' && <button type="button" onClick={() => void downloadPdf(r.id)} disabled={downloading !== null} className="mt-2 text-sm underline disabled:opacity-50 cursor-pointer">{downloading === r.id ? 'Preparing PDF...' : 'Download PDF'}</button>}
            </div>
            {r.status === 'issued' && qr[r.id] && <img src={qr[r.id]} width={160} height={160} alt={`QR code for ticket ${r.code}`} className="rounded bg-white p-1" />}
          </li>
        ))}
      </ul>
    </main>
  );
}
