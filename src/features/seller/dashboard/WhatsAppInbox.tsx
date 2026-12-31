import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/comman/ui';
import { inStoreZone } from '@/utils/storeTimeZone';
import {
  apiGetWhatsAppThread, apiListWhatsAppChats, apiReplyWhatsApp,
  type WhatsAppConversation, type WhatsAppThread,
} from '@/api/services/whatsAppInbox';

const REFRESH_MS = 15_000;

const when = (iso: string) => new Date(iso).toLocaleString([], inStoreZone(iso, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
const body = (text: string, type: string) => text || `Sent ${type === 'audio' ? 'a voice note' : type === 'image' ? 'a photo' : 'an attachment'} (it cannot be shown here yet)`;
const errorText = (e: unknown, fallback: string) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? (e instanceof Error ? e.message : fallback);

/** Customers' WhatsApp messages on the store's own number, with replies inside Meta's 24-hour window. */
export function WhatsAppInbox({ storeId }: { storeId: string }) {
  const [chats, setChats] = useState<WhatsAppConversation[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [thread, setThread] = useState<WhatsAppThread | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const loadList = useCallback(() => apiListWhatsAppChats(storeId)
    .then(res => { setChats(res.data.conversations); setListError(null); })
    .catch(e => setListError(errorText(e, 'Could not load WhatsApp messages.'))), [storeId]);
  const loadThread = useCallback((p: string) => apiGetWhatsAppThread(storeId, p)
    .then(res => setThread(res.data))
    .catch(e => setSendError(errorText(e, 'Could not load this conversation.'))), [storeId]);

  useEffect(() => {
    const tick = () => { void (phone ? loadThread(phone).then(loadList) : loadList()); };
    tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => clearInterval(id);
  }, [phone, loadList, loadThread]);

  const open = (p: string) => { setPhone(p); setThread(null); setDraft(''); setSendError(null); };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!phone || !draft.trim() || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await apiReplyWhatsApp(storeId, phone, draft.trim());
      setDraft('');
      await loadThread(phone);
    } catch (err) {
      setSendError(errorText(err, 'Message was not sent.'));
    } finally {
      setSending(false);
    }
  };

  const shown = thread && thread.phone === phone ? thread : null;
  const name = chats?.find(c => c.phone === phone)?.name;

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <aside className={`${phone ? 'hidden md:block' : 'block'} w-full md:w-80 shrink-0 overflow-y-auto border-r border-bone`}>
        {listError && (
          <div role="alert" className="p-4 text-sm">
            {listError} <button type="button" className="font-semibold underline" onClick={() => void loadList()}>Retry</button>
          </div>
        )}
        {!listError && chats === null && <p className="p-4 text-sm opacity-60">Loading…</p>}
        {chats?.length === 0 && <p className="p-4 text-sm opacity-70">No WhatsApp messages yet. When a customer writes to your WhatsApp number, the chat appears here.</p>}
        {chats?.map(c => (
          <button key={c.phone} type="button" onClick={() => open(c.phone)} aria-current={c.phone === phone}
            className={`flex w-full items-center gap-3 border-b border-bone px-4 py-3 text-left ${c.phone === phone ? 'bg-bone/60' : ''}`}>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{c.name ?? `+${c.phone}`}</span>
              <span className="block truncate text-xs opacity-70">{c.lastDirection === 'out' ? 'You: ' : ''}{body(c.lastText, c.lastType)}</span>
            </span>
            {c.unread > 0 && <span className="rounded-full bg-brand-orange px-2 py-0.5 text-xs font-semibold text-white">{c.unread}</span>}
          </button>
        ))}
      </aside>

      <section className={`${phone ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>
        {!phone && <p className="m-auto p-6 text-sm opacity-60">Choose a chat to read it.</p>}
        {phone && (
          <>
            <header className="flex items-center gap-3 border-b border-bone px-4 py-3">
              <button type="button" className="md:hidden" aria-label="Back to chats" onClick={() => setPhone(null)}><ArrowLeft size={18} /></button>
              <div>
                <p className="m-0 text-sm font-semibold">{name ?? `+${phone}`}</p>
                {name && <p className="m-0 text-xs opacity-60">+{phone}</p>}
              </div>
            </header>
            <ol className="m-0 flex flex-1 list-none flex-col-reverse gap-2 overflow-y-auto p-4" aria-live="polite">
              {!shown && <li className="text-sm opacity-60">Loading…</li>}
              {shown && [...shown.messages].reverse().map(m => (
                <li key={m.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.direction === 'out' ? 'self-end bg-brand-orange/15' : 'self-start bg-bone'}`}>
                  <p className="m-0 whitespace-pre-wrap break-words">{body(m.text, m.type)}</p>
                  <p className="m-0 mt-1 text-[11px] opacity-60">
                    {when(m.sentAt)}{m.direction === 'out' && m.status ? ` · ${m.status}` : ''}
                  </p>
                  {m.error && <p className="m-0 text-xs text-red-600">{m.error}</p>}
                </li>
              ))}
            </ol>
            {sendError && <p role="alert" className="m-0 px-4 pb-1 text-xs text-red-600">{sendError}</p>}
            {shown && !shown.replyUntil ? (
              <p className="m-0 border-t border-bone p-4 text-sm opacity-70">WhatsApp allows a reply only within 24 hours of the customer’s last message. You can answer when they write again.</p>
            ) : (
              <form onSubmit={send} className="flex items-end gap-2 border-t border-bone p-3">
                <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={1} maxLength={4096} aria-label="Reply on WhatsApp" placeholder="Type a reply"
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                  className="min-h-10 flex-1 resize-none rounded-xl border border-bone px-3 py-2 text-sm" />
                <Button type="submit" disabled={!shown || !draft.trim() || sending}><Send size={16} /> Send</Button>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}
