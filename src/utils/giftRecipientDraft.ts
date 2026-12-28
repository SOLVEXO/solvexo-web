/**
 * "Send as a gift" details typed on the open product page, read by the cart when that product is added — so every add
 * button of every theme (add to cart, buy now, sticky bar) carries them without passing them around.
 */
export interface GiftRecipientDraft {
  recipientEmail: string;
  recipientName?: string;
  message?: string;
  sendOn?: string;
}

const drafts = new Map<string, GiftRecipientDraft>();

export function setGiftRecipientDraft(productId: string, draft: GiftRecipientDraft | null): void {
  if (draft) drafts.set(productId, draft);
  else drafts.delete(productId);
}

export const getGiftRecipientDraft = (productId: string): GiftRecipientDraft | undefined => drafts.get(productId);

export const validRecipientEmail = (email: string): boolean => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim());
