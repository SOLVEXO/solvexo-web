import { freshcartTheme as t } from '../../theme.config';
import { ts } from '@/utils/tStatic';
import { Card } from '../../ui/freshcartForm';
import { useWhatsAppUpdates } from '../../../core/checkout/useWhatsAppUpdates';

/** Permission for order messages on WhatsApp; renders nothing when the store does not send them. */
export function WhatsAppUpdatesField({ checkoutId }: { checkoutId: string }) {
  const w = useWhatsAppUpdates(checkoutId);
  if (!w.show) return null;
  return (
    <Card>
      <label className="flex cursor-pointer items-start gap-2 text-sm" style={{ color: t.colors.ink }}>
        <input type="checkbox" className="mt-0.5 size-4 shrink-0" style={{ accentColor: t.colors.accent }} checked={w.enabled} onChange={e => void w.toggle(e.target.checked)} />
        <span>{ts('checkout.whatsappUpdates', 'Send my order updates on WhatsApp to my delivery phone number')}</span>
      </label>
      {w.failed && <p role="alert" className="m-0 mt-1 text-xs" style={{ color: t.colors.danger }}>{ts('checkout.whatsappUpdatesError', 'Could not save this choice.')}</p>}
    </Card>
  );
}
