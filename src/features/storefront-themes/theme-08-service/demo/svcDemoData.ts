import type { Section } from '@/api/services/storefrontTypes';

/** Sample content for the Theme Library preview only (before a seller installs the theme). No photos: nothing here is a real business. */
export const SVC_DEMO_STORE = {
  name: 'Service',
  tagline: 'Book trusted services in minutes',
  description: 'A clean, modern site for any service business: services, booking, pricing, team and reviews.',
};

const section = (_id: string, key: string, settings: Record<string, unknown>, blocks: Record<string, unknown>[] = []): Section => ({
  _id, type: 'theme_section', settings: { sectionKey: key, ...settings },
  blocks: blocks.map((b, i) => ({ _id: `${_id}-b${i}`, type: 'theme_block', settings: { blockKey: `${key}.${String(b.__kind)}`, ...Object.fromEntries(Object.entries(b).filter(([k]) => k !== '__kind')) } })),
} as unknown as Section);

export const SVC_DEMO_SECTIONS: Section[] = [
  section('d-hero', 'svc.hero', { heading: 'Welcome', showBooking: false, badge: 'Book online in a minute', proof: 'Rated 4.9 by 2,000+ customers' }, [
    { __kind: 'slide', eyebrow: 'Book online in a minute', heading: 'Services you can count on', text: 'Choose a service, pick a time and we take care of the rest.', buttonLabel: 'Book now', link: { linkType: 'search' } },
  ]),
  section('d-services', 'svc.services', { heading: 'Our services', intro: 'Everything we do, in one place.', columns: 3 }, [
    { __kind: 'service', icon: 'sparkles', title: 'Standard service', text: 'Our most requested service, done properly every time.', price: 'From $49', duration: '2 hours', buttonLabel: 'Book now' },
    { __kind: 'service', icon: 'users', title: 'Consultation', text: 'Talk to a specialist about what you need.', price: 'Free', duration: '20 min', buttonLabel: 'Book a call' },
    { __kind: 'service', icon: 'shield', title: 'Premium package', text: 'The full treatment, with priority scheduling.', price: 'From $149', duration: '4 hours', buttonLabel: 'Book now' },
  ]),
  section('d-process', 'svc.process', { heading: 'How it works', layout: 'horizontal' }, [
    { __kind: 'step', title: 'Choose a service', text: 'Pick what you need and a time that suits you.' },
    { __kind: 'step', title: 'We do the work', text: 'Our team arrives on time and takes care of everything.' },
    { __kind: 'step', title: 'You relax', text: 'Check the result. If it is not right, we fix it.' },
  ]),
  section('d-stats', 'svc.spec_highlights', { heading: 'Trusted by our customers', intro: '' }, [
    { __kind: 'spec', value: '5,000+', title: 'Happy customers' },
    { __kind: 'spec', value: '4.9', title: 'Average rating' },
    { __kind: 'spec', value: '10 yrs', title: 'Experience' },
    { __kind: 'spec', value: '24h', title: 'Reply time' },
  ]),
  section('d-pricing', 'svc.pricing', { heading: 'Simple pricing' }, [
    { __kind: 'plan', name: 'Basic', text: 'For a quick fix', price: '$49', period: 'per visit', features: 'One service\nStandard supplies\nSatisfaction guarantee', buttonLabel: 'Choose Basic', link: { linkType: 'search' } },
    { __kind: 'plan', name: 'Standard', text: 'Most booked', price: '$99', period: 'per visit', features: 'Everything in Basic\nExtra time\nPriority scheduling', buttonLabel: 'Choose Standard', link: { linkType: 'search' }, highlighted: true, badge: 'Most popular' },
    { __kind: 'plan', name: 'Premium', text: 'The full treatment', price: '$179', period: 'per visit', features: 'Everything in Standard\nDedicated specialist\nFollow-up visit', buttonLabel: 'Choose Premium', link: { linkType: 'search' } },
  ]),
  section('d-areas', 'svc.areas', { heading: 'Where we work', areas: 'Downtown\nNorth side\nEast side\nWest end\nSuburbs', note: 'Not on the list? Send us a message.' }),
  section('d-cta', 'svc.cta_band', { heading: 'Ready to get started?', text: 'Book a time that suits you, or send us a message.', tone: 'accent', buttonLabel: 'Book now', buttonLink: { linkType: 'search' } }),
];
