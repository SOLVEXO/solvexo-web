import { items, sec } from './gravityHomeLayout';

/**
 * Whole-home starting points for Gravity's four other looks (Artbox, Gold, Everbloom, GenZ): the same section order as each original demo,
 * with neutral texts and no photos (the seller picks their own). Pair a layout with the matching style in Theme settings.
 */
const scroll = (a: string, b: string, c: string, d: string, over: Record<string, unknown> = {}) =>
  sec('gravity.scroll_list', { textSize: 30, speed: 100, ...over }, [{ text: a }, { text: b, stroke: 'yes' }, { text: c }, { text: d, stroke: 'yes' }]);
const reviews = () => sec('gravity.testimonials', {}, [
  { rating: 5, text: 'Beautiful quality. It arrived quickly and looks even better in person.', author: 'Customer', location: '' },
  { rating: 5, text: 'Exactly what I hoped for. I will order again.', author: 'Customer', location: '' },
  { rating: 5, text: 'Lovely service from start to finish.', author: 'Customer', location: '' },
]);

export function buildArtboxHome() {
  return [
    sec('gravity.premium_hero', { eyebrow: 'New collection', heading: 'Art for every wall', text: 'Original pieces chosen with care.', button1: 'Shop now' }),
    sec('gravity.collection_list', {}, items(4)),
    scroll('Original artwork', 'Free shipping', 'Secure packaging', 'Made to last'),
    sec('gravity.featured_collection', { heading: 'TRENDING // ART' }),
    sec('gravity.info_image', {}),
    sec('gravity.featured_collection', { heading: 'NEW // ARRIVALS' }),
    sec('gravity.countdown', {}),
    sec('gravity.testimonials', {}, [
      { rating: 5, text: 'A beautiful piece that changed the whole room.', author: 'Customer', location: '' },
      { rating: 5, text: 'Careful packaging and fast delivery.', author: 'Customer', location: '' },
    ]),
    scroll('Follow us', 'New drops', 'Join the family', 'Art daily', { look: 'light' }),
    sec('gravity.featured_blog', { heading: 'FROM THE JOURNAL' }),
    sec('gravity.multicolumn', {}, items(4, { buttonLabel: 'Shop' })),
    sec('gravity.gallery', {}, items(5)),
  ];
}

export function buildGoldHome() {
  return [
    sec('gravity.luxury_marquee', { words: 'Fine // Jewellery //', text: 'Pieces made to be worn every day.', button: 'Shop now' }),
    sec('gravity.stair_slider', {}, items(5)),
    scroll('Hallmarked', 'Free insured delivery', 'Easy returns', 'Gift wrapping', { look: 'light' }),
    sec('gravity.featured_collection', { heading: 'BEST // SELLERS' }),
    sec('gravity.image_banner', { heading: 'The new collection', subheading: 'Just arrived', buttonLabel: 'Shop now' }),
    sec('gravity.section_heading', { eyebrow: 'Our collections', heading: 'Find your signature piece', text: 'Rings, necklaces, bracelets and more.' }),
    sec('gravity.collection_list', {}, items(6)),
    sec('gravity.hotspots', {}),
    sec('gravity.sticky_story', {}, items(3)),
    sec('gravity.countdown', {}),
    sec('gravity.feature_grid', {}, [
      { mark: '01', title: 'Certified materials', text: 'Every piece is checked and certified.' },
      { mark: '02', title: 'Free resizing', text: 'We adjust the size for you.' },
      { mark: '03', title: 'Lifetime care', text: 'Cleaning and care at no cost.' },
      { mark: '04', title: 'Secure delivery', text: 'Insured shipping to your door.' },
    ]),
    sec('gravity.testimonial_image', { quote: 'The ring is perfect. The quality is exceptional.', name: 'Customer', role: '' }),
    sec('gravity.gallery', {}, items(5)),
    scroll('Follow us', 'New drops', 'Join the family', 'Shine daily', { look: 'light', direction: 'right' }),
    sec('gravity.newsletter', {}),
    sec('gravity.multicolumn', {}, items(4, { buttonLabel: 'Shop' })),
  ];
}

export function buildEverbloomHome() {
  return [
    sec('gravity.timeline_slider', { heading: 'Grow with us' }, [
      { year: 'Spring', title: 'Start small', text: 'Pick easy plants for your first corner.' },
      { year: 'Summer', title: 'Keep them happy', text: 'Light and water, the simple way.' },
      { year: 'Autumn', title: 'Prepare', text: 'Get ready for the cooler months.' },
    ]),
    sec('gravity.collection_list', {}, items(4)),
    scroll('Healthy plants', 'Free delivery', 'Care guides included', 'Grown with love'),
    sec('gravity.featured_collection', { heading: 'BEST // SELLERS' }),
    sec('gravity.image_banner', { heading: 'Bring the garden home', subheading: 'This season', buttonLabel: 'Shop now' }),
    sec('gravity.featured_collection', { heading: 'NEW // ARRIVALS' }),
    sec('gravity.stair_slider', {}, items(5)),
    sec('gravity.rich_text', { heading: 'Plants make a house a home', text: 'We grow and pack every plant ourselves, so it arrives healthy and ready to thrive.', buttonLabel: 'Learn more' }),
    sec('gravity.sticky_story', {}, items(3)),
    sec('gravity.before_after', { heading: 'Before and after' }),
    sec('gravity.countdown', {}),
    sec('gravity.info_image', {}),
    sec('gravity.testimonial_image', { quote: 'My plants have never looked better.', name: 'Customer', role: '' }),
    sec('gravity.newsletter', {}),
    sec('gravity.gallery', {}, items(5)),
  ];
}

export function buildGenzHome() {
  return [
    sec('gravity.hero_banner', {}, [{ heading: 'Made for play', text: 'Bright new styles for every day.', buttonLabel: 'Shop now', bgColor: '#3b4a2f', textColor: '#ffffff' }]),
    sec('gravity.hover_grid', { heading: 'Shop by age' }, [
      { heading: '0-2 years', text: 'Soft and gentle.' }, { heading: '3-6 years', text: 'Made to move.' }, { heading: '7-12 years', text: 'Ready for anything.' },
    ]),
    sec('gravity.featured_collection', { heading: 'TOP // PICKS' }),
    sec('gravity.collection_list', {}, items(6)),
    scroll('Free delivery', 'Easy returns', 'Kind to skin', 'New every week'),
    sec('gravity.hotspots', {}),
    sec('gravity.image_banner', { heading: 'The new drop', subheading: 'Just in', buttonLabel: 'Shop now' }),
    sec('gravity.countdown', {}),
    sec('gravity.timeline_slider', { heading: 'Our story' }, [
      { year: 'Day 1', title: 'A simple idea', text: 'Clothes kids love and parents trust.' },
      { year: 'Today', title: 'Growing together', text: 'Thousands of happy families.' },
    ]),
    sec('gravity.featured_blog', { heading: 'FROM THE BLOG' }),
    reviews(),
    sec('gravity.accordion_banner', { heading: 'Pick a look' }, [
      { heading: 'Everyday', text: 'Comfortable favourites.' }, { heading: 'Party', text: 'Stand-out styles.' }, { heading: 'Outdoor', text: 'Built for adventure.' },
    ]),
    sec('gravity.quick_links', { heading: 'Shop by' }, [{ label: 'New in' }, { label: 'Best sellers' }, { label: 'Sale' }]),
    scroll('Follow us', 'New drops', 'Join the family', 'Play daily', { look: 'light', direction: 'right' }),
    sec('gravity.newsletter', {}),
    sec('gravity.multicolumn', {}, items(4, { buttonLabel: 'Shop' })),
    sec('gravity.gallery', {}, items(5)),
  ];
}
