const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Opens a clean page with the QR code and the store's name so the seller can print it for a counter, a flyer or a parcel. */
export function printReviewQr(qrDataUrl: string, storeName: string): void {
  const w = window.open('', '_blank', 'width=520,height=680');
  if (!w) return;
  const name = escapeHtml(storeName || 'our store');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Review QR</title>
<style>
  @page { margin: 0 }
  body { margin: 0; padding: 48px 32px; font-family: system-ui, sans-serif; text-align: center; color: #141413 }
  h1 { font-size: 26px; margin: 0 0 6px } p { margin: 0 0 24px; color: #555; font-size: 15px }
  img { width: 300px; height: 300px }
</style></head><body>
<h1>Loved shopping at ${name}?</h1><p>Scan to leave a review. It takes a minute.</p>
<img src="${qrDataUrl}" alt="QR code">
</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}
