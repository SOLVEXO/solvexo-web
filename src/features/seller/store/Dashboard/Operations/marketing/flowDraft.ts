import type { FlowInput, FlowStep, FlowTrigger } from '@/api/services/marketingFlows';

export const TRIGGER_LABEL: Record<FlowTrigger, string> = {
  subscribed: 'Someone subscribes to your emails',
  first_order: 'A customer places their first order',
  order_placed: 'A customer places an order',
  abandoned_cart: 'A customer leaves a cart without buying (after 1 hour)',
};

/** Default for the "stop when they order" switch: on for abandoned carts, off otherwise (same rule as the server). */
export const defaultExitOnOrder = (t: FlowTrigger): boolean => t === 'abandoned_cart';

export const MAX_STEPS = 12;

export const FLOW_TAGS = ['{{customerName}}', '{{storeName}}', '{{shopUrl}}', '{{discountCode}}', '{{orderNumber}}'];

export const newStep = (type: FlowStep['type']): FlowStep =>
  type === 'wait' ? { type: 'wait', amount: 1, unit: 'days' }
    : type === 'email' ? { type: 'email', subject: '', message: '', discountCode: '', ctaLabel: 'Shop now' }
      : { type: 'condition', segmentId: '', mode: 'in' };

export const blankFlow = (): FlowInput => ({ name: '', trigger: 'subscribed', steps: [newStep('email')], exitOnOrder: false });

/** Ready-made starting points. The seller still reads and edits every email before switching the flow on. */
export const FLOW_TEMPLATES: { id: string; title: string; description: string; build: () => FlowInput }[] = [
  {
    id: 'welcome', title: 'Welcome series', description: 'A welcome email, then a second one three days later.',
    build: () => ({
      name: 'Welcome series', trigger: 'subscribed',
      steps: [
        { type: 'email', subject: 'Welcome to {{storeName}}', message: "Hi {{customerName}},\n\nThanks for subscribing! You'll be the first to hear about new arrivals and offers from {{storeName}}.", discountCode: '', ctaLabel: 'Start shopping' },
        { type: 'wait', amount: 3, unit: 'days' },
        { type: 'email', subject: 'Have you found something you like?', message: 'Hi {{customerName}},\n\nHere is a quick reminder of what you can find at {{storeName}}. Take a look whenever you are ready.', discountCode: '', ctaLabel: 'Browse the store' },
      ],
    }),
  },
  {
    id: 'thanks', title: 'Thank you and follow up', description: 'After every order: a thank-you note a few days later.',
    build: () => ({
      name: 'Thank you after an order', trigger: 'order_placed',
      steps: [
        { type: 'wait', amount: 3, unit: 'days' },
        { type: 'email', subject: 'Thank you for your order {{orderNumber}}', message: 'Hi {{customerName}},\n\nThanks again for ordering from {{storeName}}. We hope you love it. If there is anything we can do, just reply to this email.', discountCode: '', ctaLabel: 'Shop again' },
      ],
    }),
  },
  {
    id: 'cart', title: 'Abandoned cart', description: 'A reminder an hour after someone leaves a cart, a second one the next day. Stops when they order.',
    build: () => ({
      name: 'Abandoned cart', trigger: 'abandoned_cart', exitOnOrder: true,
      steps: [
        { type: 'email', subject: 'You left something in your cart', message: 'Hi {{customerName}},\n\nYou left some items in your cart at {{storeName}}. They are still waiting for you.', discountCode: '', ctaLabel: 'Back to my cart' },
        { type: 'wait', amount: 1, unit: 'days' },
        { type: 'email', subject: 'Still thinking it over?', message: 'Hi {{customerName}},\n\nYour cart at {{storeName}} is still saved. Come back and finish your order whenever you are ready.', discountCode: '', ctaLabel: 'Finish my order' },
      ],
    }),
  },
  {
    id: 'second', title: 'Encourage a second order', description: 'For new customers: a reminder a week after their first order.',
    build: () => ({
      name: 'Second order nudge', trigger: 'first_order',
      steps: [
        { type: 'wait', amount: 7, unit: 'days' },
        { type: 'email', subject: 'Ready for your next order, {{customerName}}?', message: 'Hi {{customerName}},\n\nIt has been a week since your first order at {{storeName}}. Come and see what is new.', discountCode: '', ctaLabel: 'See what is new' },
      ],
    }),
  },
];

/** The same rules the server enforces, so a mistake is shown before saving. Returns the first problem or null. */
export function flowProblem(f: FlowInput): string | null {
  if (!f.name.trim()) return 'Give the flow a name.';
  if (f.steps.length === 0) return 'Add at least one step.';
  if (f.steps.length > MAX_STEPS) return `A flow can have at most ${MAX_STEPS} steps.`;
  for (let i = 0; i < f.steps.length; i++) {
    const s = f.steps[i];
    const at = `Step ${i + 1}: `;
    if (s.type === 'wait') {
      if (!Number.isInteger(s.amount) || s.amount < 1) return `${at}wait at least 1 ${s.unit === 'hours' ? 'hour' : 'day'}.`;
      if (s.unit === 'hours' && s.amount > 720) return `${at}wait at most 720 hours (use days for longer).`;
      if (s.unit === 'days' && s.amount > 90) return `${at}wait at most 90 days.`;
    } else if (s.type === 'email') {
      if (!s.subject.trim()) return `${at}the email needs a subject.`;
      if (!s.message.trim()) return `${at}the email needs a message.`;
    } else if (!s.segmentId) return `${at}pick a customer segment.`;
  }
  if (!f.steps.some((s) => s.type === 'email')) return 'A flow needs at least one email.';
  if (f.steps[f.steps.length - 1].type !== 'email') return 'End the flow with an email: a wait or condition at the end does nothing.';
  return null;
}

/** "3 emails · 2 waits" for the list card. */
export function stepSummary(steps: FlowStep[]): string {
  const n = (t: FlowStep['type']) => steps.filter((s) => s.type === t).length;
  const parts = [`${n('email')} email${n('email') === 1 ? '' : 's'}`];
  if (n('wait')) parts.push(`${n('wait')} wait${n('wait') === 1 ? '' : 's'}`);
  if (n('condition')) parts.push(`${n('condition')} condition${n('condition') === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

export function moveStep<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = list.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}
