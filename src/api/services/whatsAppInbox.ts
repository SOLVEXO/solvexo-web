import client from '../client';

export interface WhatsAppConversation { phone: string; name: string | null; lastText: string; lastType: string; lastDirection: 'in' | 'out'; lastAt: string; unread: number }
export interface WhatsAppChatLine { id: string; direction: 'in' | 'out'; text: string; type: string; status: string | null; error: string | null; sentAt: string }
export interface WhatsAppThread { phone: string; replyUntil: string | null; messages: WhatsAppChatLine[] }

const base = (storeId: string) => `/api/store/${storeId}/whatsapp-inbox`;

export function apiListWhatsAppChats(storeId: string) {
  return client.get<never, { success: boolean; data: { connected: boolean; conversations: WhatsAppConversation[] } }>(base(storeId), { toast: false });
}
export function apiGetWhatsAppThread(storeId: string, phone: string) {
  return client.get<never, { success: boolean; data: WhatsAppThread }>(`${base(storeId)}/${phone}`, { toast: false });
}
export function apiReplyWhatsApp(storeId: string, phone: string, text: string) {
  return client.post<never, { success: boolean; data: WhatsAppChatLine }>(`${base(storeId)}/${phone}/reply`, { text }, { toast: false });
}
