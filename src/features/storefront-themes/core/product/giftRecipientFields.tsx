import { useEffect, useState } from 'react';
import { ts } from '../../../../utils/tStatic';
import { setGiftRecipientDraft } from '../../../../utils/giftRecipientDraft';

const dayIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inputClass = 'h-11 w-full rounded-lg border border-current/30 bg-transparent px-3 text-sm outline-none focus:border-current';

/** Gift card products: "Send as a gift" (recipient, message, delivery day). Theme-neutral; renders nothing for other products. */
export function GiftRecipientFields({ product }: { product: any }) {
  const productId: string | null = product?.digital?.giftCard?.enabled ? String(product._id) : null;
  const [isGift, setIsGift] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sendOn, setSendOn] = useState('');

  useEffect(() => {
    if (!productId) return;
    setGiftRecipientDraft(productId, isGift ? { recipientEmail: email.trim(), recipientName: name.trim() || undefined, message: message.trim() || undefined, sendOn: sendOn || undefined } : null);
    return () => setGiftRecipientDraft(productId, null);
  }, [productId, isGift, email, name, message, sendOn]);

  if (!productId) return null;
  const today = new Date();
  const yearAhead = new Date(); yearAhead.setFullYear(yearAhead.getFullYear() + 1);

  return (
    <div className="my-3 flex flex-col gap-3">
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />
        <span>
          <span className="font-medium">{ts('gift.sendAsGift', 'Send as a gift')}</span>
          <span className="block text-[13px] opacity-70">{isGift ? ts('gift.giftHint', 'We email the code to your recipient and send you a confirmation.') : ts('gift.selfHint', 'The code will be emailed to you.')}</span>
        </span>
      </label>
      {isGift && (
        <>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {ts('gift.recipientEmail', 'Recipient email')}
            <input type="email" autoComplete="off" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {ts('checkout.recipientName', 'Recipient name')}
            <input type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {ts('gift.message', 'Message')}
            <textarea rows={3} maxLength={480} value={message} onChange={(e) => setMessage(e.target.value)} className={`${inputClass} h-auto py-2`} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {ts('gift.sendOn', 'Send on')}
            <input type="date" value={sendOn} min={dayIso(today)} max={dayIso(yearAhead)} onChange={(e) => setSendOn(e.target.value)} className={inputClass} />
            <span className="text-xs font-normal opacity-70">{ts('gift.sendOnHint', 'Optional. Leave empty to send it right after payment.')}</span>
          </label>
        </>
      )}
    </div>
  );
}
