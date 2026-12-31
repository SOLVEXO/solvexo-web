/** One-click FAQ page like the real theme's: three question groups beside photos (switching sides) and a contact banner. */
export function buildGravityFaqPage() {
  const sec = (key: string, settings: Record<string, unknown>, blocks: Record<string, unknown>[] = []) => ({
    type: 'theme_section' as const,
    settings: { sectionKey: key, ...settings },
    blocks: blocks.map(b => ({ type: 'theme_block', settings: { blockKey: `${key}.item`, ...b } })),
  });
  const q = (...questions: string[]) => questions.map(question => ({ question, answer: 'Write your answer here.' }));
  return [
    sec('gravity.faq_group', { heading: 'Products', imageSide: 'left' }, q('What size should I order?', 'What material is this made of?', 'How should I care for this product?', 'Do you offer gift cards?')),
    sec('gravity.faq_group', { heading: 'Orders', imageSide: 'right' }, q('How do I make a purchase?', 'How do I know if my order is confirmed?', 'Can I change my shipping address?', 'Can I order without an account?')),
    sec('gravity.faq_group', { heading: 'Shipping & Returns', imageSide: 'left' }, q('What are your shipping charges?', 'How long does delivery take?', 'How can I track my shipment?', 'What is your return policy?')),
    sec('gravity.image_banner', { heading: "DIDN'T FIND YOUR ANSWER?", text: 'Our team is happy to help with anything about our products, orders or returns.', buttonLabel: 'CONTACT US', position: 'middle_center', height: 'half' }),
  ];
}
