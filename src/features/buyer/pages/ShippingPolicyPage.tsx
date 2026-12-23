import { usePageTitle } from '@/hooks/usePageTitle';
import { LegalPageLayout, type LegalSection } from '@/components/comman/ui';
import { CONTACT_LINE, SALES_EMAIL, SUPPORT_PHONE } from '@/utils/contact';

const SECTIONS: LegalSection[] = [
  {
    id: 'online-delivery',
    title: 'Delivered Online',
    body: [
      'Solvexo plans are online software. Nothing is shipped: you use Solvexo in your web browser and in our apps, and there are no shipping or delivery charges.',
    ],
  },
  {
    id: 'when-you-get-access',
    title: 'When You Get Access',
    body: [
      'Your store and its free trial are ready as soon as you sign up.',
      'Card payments: your plan is active as soon as the payment goes through.',
      'Bank transfer: your plan usually opens as soon as you upload your payment receipt, and is confirmed once we have checked the payment, normally within 3 working days.',
      'Your invoices are always available in Settings → Plan & billing in your store dashboard.',
    ],
  },
  {
    id: 'access-problems',
    title: 'If You Cannot Access Your Plan',
    body: [
      `If you have paid and your plan is not active, email ${SALES_EMAIL} or call ${SUPPORT_PHONE} and we will sort it out the same working day.`,
    ],
  },
  {
    id: 'store-orders',
    title: 'Orders From Stores on Solvexo',
    body: [
      'Stores that run on Solvexo ship their own orders, with their own couriers. Each store shows its delivery areas, charges and times at its checkout. For questions about a delivery, contact the store you ordered from.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    body: [CONTACT_LINE],
  },
];

export function ShippingPolicyPage() {
  usePageTitle('Shipping & Delivery Policy');
  return (
    <LegalPageLayout
      title="Shipping & Delivery Policy"
      subtitle="How and when you get access to your Solvexo plan."
      lastUpdated="December 23, 2026"
      sections={SECTIONS}
      relatedPages={[
        { title: 'Refund & Cancellation Policy', description: 'How cancelling a Solvexo plan works, and when you can get your money back.', path: '/refund-policy' },
        { title: 'Return Policy', description: 'Returns for Solvexo plans and for orders from stores on Solvexo.', path: '/return-policy' },
      ]}
    />
  );
}
