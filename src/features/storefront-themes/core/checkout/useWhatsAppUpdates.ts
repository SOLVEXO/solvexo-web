import { useEffect, useState } from 'react';
import { apiGetWhatsAppUpdates, apiSetWhatsAppUpdates } from '@/api/services/checkout';

/** The buyer's "order updates on WhatsApp" choice. `show` is false unless the store really sends them. Never ticked for the buyer. */
export function useWhatsAppUpdates(checkoutId: string) {
  const [show, setShow] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    apiGetWhatsAppUpdates(checkoutId)
      .then(res => { if (live && res?.data) { setShow(res.data.available); setEnabled(res.data.enabled); } })
      .catch(() => {});
    return () => { live = false; };
  }, [checkoutId]);

  async function toggle(next: boolean) {
    setEnabled(next);
    setFailed(false);
    try { const res = await apiSetWhatsAppUpdates(checkoutId, next); if (res?.data) setEnabled(res.data.enabled); }
    catch { setEnabled(!next); setFailed(true); }
  }
  return { show, enabled, failed, toggle };
}
