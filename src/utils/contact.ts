/** Where people email Solvexo directly (sales, plan enquiries, general contact). */
export const SALES_EMAIL = 'sales@solvexo.store';

/** `mailto:` link to SALES_EMAIL, optionally with a subject. */
export function salesMailto(subject?: string): string {
  return `mailto:${SALES_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}

/** Customer service number, as people dial it in Pakistan, and the `tel:` link for it. */
export const SUPPORT_PHONE = '0321 1167555';
export const SUPPORT_PHONE_TEL = 'tel:+923211167555';

/** Customer service hours (English; the public pages' text files carry the Arabic). */
export const SUPPORT_HOURS = 'Monday to Friday, 10am to 7pm (Pakistan time)';

/** Business name and permanent office address, as shown on the contact page, footer and legal pages. */
export const BUSINESS_NAME = 'Solvexo';
export const OFFICE_ADDRESS = 'Office No. 208, 2nd Floor, Shayan Iconic Tower, Shaheed-e-Millat Road, DMS, Karachi, Pakistan';

/** One line for the "Contact us" section of each policy page. */
export const CONTACT_LINE = `${BUSINESS_NAME}, ${OFFICE_ADDRESS}. Phone: ${SUPPORT_PHONE} (${SUPPORT_HOURS}). Email: ${SALES_EMAIL}.`;
