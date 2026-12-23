import { usePageTitle } from '@/hooks/usePageTitle';
import { LegalPageLayout, type LegalSection } from '@/components/comman/ui';
import { CONTACT_LINE, SALES_EMAIL, SUPPORT_HOURS, SUPPORT_PHONE } from '@/utils/contact';

// The rules here are the owner's (December 2026): free trial, cancel any time, monthly payments not refunded once the
// period has started, yearly payments refunded in full within 14 days.
const SECTIONS: LegalSection[] = [
  {
    id: 'scope',
    title: 'What This Policy Covers',
    body: [
      'This Refund & Cancellation Policy applies to Solvexo plans: the monthly or yearly subscription a seller pays Solvexo to run their online store and point of sale. Prices are listed on our Pricing page, in Pakistani rupees (PKR) on our Pakistan site.',
      'If you bought something from a store that runs on Solvexo, that store\'s own refund policy applies. Please contact the store directly; see our Return Policy for details.',
    ],
  },
  {
    id: 'free-trial',
    title: 'Free Trial',
    body: [
      'New stores start with a free trial. The length of the trial is shown on our Pricing page. You can cancel at any time during the trial and you will not be charged for it.',
    ],
  },
  {
    id: 'cancelling',
    title: 'Cancelling Your Plan',
    body: [
      'You can cancel your plan at any time from Settings → Plan & billing in your store dashboard, or by contacting us.',
      'When you cancel, your plan stays active until the end of the period you have already paid for, and you will not be charged again.',
    ],
  },
  {
    id: 'monthly',
    title: 'Monthly Plans',
    body: [
      'Monthly payments are not refunded once the billing month has started. Cancel before your next billing date to stop the next payment.',
    ],
    callout: { type: 'info', text: 'Monthly payments are not refunded once the billing month has started. Cancel before your next billing date to stop the next payment.' },
  },
  {
    id: 'yearly',
    title: 'Yearly Plans',
    body: [
      'If you are not happy with a yearly plan, ask for a refund within 14 days of the yearly payment and we will refund it in full.',
      'After 14 days, yearly payments are not refunded. Your plan stays active until the end of the year you paid for.',
    ],
  },
  {
    id: 'mistakes',
    title: 'Charges Made by Mistake',
    body: [
      'If you were charged twice, charged the wrong amount, or charged after you cancelled, tell us and we will refund the wrong charge in full.',
    ],
  },
  {
    id: 'how-to-ask',
    title: 'How to Ask for a Refund',
    body: [
      `Email ${SALES_EMAIL} or call ${SUPPORT_PHONE} (${SUPPORT_HOURS}). Please include your store name, the date and amount of the payment, and its reference or transaction ID.`,
      'We reply within one working day and tell you whether the refund is approved.',
    ],
  },
  {
    id: 'how-refunds-are-paid',
    title: 'How Refunds Are Paid',
    body: [
      'Approved refunds are paid back the way you paid: to the same card for card payments, or to the bank account the money came from for bank transfers. All refunds are made in the currency you paid in.',
      'We send approved refunds within 7 working days. Your bank or card issuer may take a few more days to show the money in your account.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    body: [CONTACT_LINE],
  },
];

export function RefundPolicyPage() {
  usePageTitle('Refund & Cancellation Policy');
  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      subtitle="How cancelling a Solvexo plan works, and when you can get your money back."
      lastUpdated="December 23, 2026"
      sections={SECTIONS}
      relatedPages={[
        { title: 'Return Policy', description: 'Returns for Solvexo plans and for orders from stores on Solvexo.', path: '/return-policy' },
        { title: 'Terms of Service', description: 'The rules and guidelines for using Solvexo as a buyer or seller.', path: '/terms-of-service' },
      ]}
    />
  );
}
