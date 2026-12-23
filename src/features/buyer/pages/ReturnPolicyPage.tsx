import { usePageTitle } from '@/hooks/usePageTitle';
import { LegalPageLayout, type LegalSection } from '@/components/comman/ui';
import { CONTACT_LINE } from '@/utils/contact';

const SECTIONS: LegalSection[] = [
  {
    id: 'solvexo-plans',
    title: 'Solvexo Plans',
    body: [
      'Solvexo sells online software: plans for running an online store and point of sale. Nothing physical is sent to you, so there is nothing to return.',
      'If you want to stop using Solvexo or get your money back for a plan, our Refund & Cancellation Policy explains how cancelling works and when payments are refunded.',
    ],
  },
  {
    id: 'store-orders',
    title: 'Orders From Stores on Solvexo',
    body: [
      'Stores that run on Solvexo are independent businesses. Each store sets its own returns and exchange policy, shown on the store\'s website or product pages, and handles its own returns.',
      'To return an item, contact the store you bought it from. If you cannot reach the store, contact us with your order number and we will pass your request on to the store.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    body: [CONTACT_LINE],
  },
];

export function ReturnPolicyPage() {
  usePageTitle('Return Policy');
  return (
    <LegalPageLayout
      title="Return Policy"
      subtitle="Returns for Solvexo plans and for orders from stores on Solvexo."
      lastUpdated="December 23, 2026"
      sections={SECTIONS}
      relatedPages={[
        { title: 'Refund & Cancellation Policy', description: 'How cancelling a Solvexo plan works, and when you can get your money back.', path: '/refund-policy' },
        { title: 'Shipping & Delivery Policy', description: 'How and when you get access to your Solvexo plan.', path: '/shipping-policy' },
      ]}
    />
  );
}
