import type { ThemeCustomSectionPreset } from '../themeManifest';

/** One-click starting points for the Freshcart grocery sections (shown as cards in Add section). Copy is neutral on purpose: the seller replaces it. */
export const FRESHCART_PRESETS: Record<string, ThemeCustomSectionPreset[]> = {
  'freshcart.featured_categories': [{
    id: 'six-up',
    name: 'Six categories',
    description: 'A 6-up grid of category cards (photo + name), like the Freshcart home page.',
    settings: { heading: 'Featured Categories', style: 'grid' },
    blocks: [
      { title: 'Vegetables' }, { title: 'Fruits' }, { title: 'Dairy' },
      { title: 'Bakery' }, { title: 'Beverages' }, { title: 'Snacks' },
    ],
  }],
  'freshcart.promo_banners': [
    {
      id: 'two-up',
      name: 'Two promo banners',
      description: 'Two wide promo cards side by side with a dark Shop Now button.',
      settings: { columns: '2' },
      blocks: [
        { heading: 'Fresh Fruits & Vegetables', text: 'Get Upto 40% Off', ctaText: 'Shop Now' },
        { heading: 'Freshly Baked Buns', text: 'Get Upto 30% Off', ctaText: 'Shop Now' },
      ],
    },
    {
      id: 'three-up',
      name: 'Three promo banners',
      description: 'Three promo cards in a row.',
      settings: { columns: '3' },
      blocks: [
        { heading: 'Daily Best Sells', text: 'Up to 25% Off', ctaText: 'Shop Now' },
        { heading: 'Special Offers', text: 'Up to 50% Off', ctaText: 'Shop Now' },
        { heading: 'New Arrivals', text: 'Fresh this week', ctaText: 'Shop Now' },
      ],
    },
  ],
  'freshcart.daily_best_sells': [{
    id: 'daily-best-sells',
    name: 'Daily best sells',
    description: 'A horizontal row of product cards with a promo banner as the first cell, like the Freshcart home page.',
    settings: { heading: 'Daily Best Sells', promoHeading: '100% Organic Coffee Beans', promoText: 'Get Upto 30% Off', promoCtaText: 'Shop Now' },
    blocks: [
      { title: 'Organic Apples', price: '$4.99', compareAt: '$6.99', ctaText: 'Add' },
      { title: 'Fresh Milk', price: '$2.49', compareAt: '$3.49', ctaText: 'Add' },
      { title: 'Whole Wheat Bread', price: '$1.99', compareAt: '$2.99', ctaText: 'Add' },
    ],
  }],
  'freshcart.deal_of_day': [{
    id: 'deal',
    name: 'Deal of the day',
    description: 'Deal cards with a photo, price and a live countdown.',
    settings: { heading: 'Deal of the Day', countdownHours: '8' },
    blocks: [
      { title: 'Organic Apples', price: '$4.99', compareAt: '$6.99', ctaText: 'Shop Now' },
      { title: 'Fresh Milk', price: '$2.49', compareAt: '$3.49', ctaText: 'Shop Now' },
      { title: 'Whole Wheat Bread', price: '$1.99', compareAt: '$2.99', ctaText: 'Shop Now' },
      { title: 'Free Range Eggs', price: '$3.99', compareAt: '$4.99', ctaText: 'Shop Now' },
    ],
  }],
  'freshcart.features_strip': [{
    id: 'four-features',
    name: 'Four features',
    description: 'A row of icon + title + text features (shipping, returns, support).',
    settings: { style: 'plain' },
    blocks: [
      { icon: 'truck', title: 'Free Shipping', description: 'On all orders over $50.' },
      { icon: 'refresh', title: 'Easy Returns', description: '30-day return policy.' },
      { icon: 'shield', title: 'Secure Checkout', description: 'Safe & encrypted payments.' },
      { icon: 'headphones', title: 'Support', description: 'Here to help you 24/7.' },
    ],
  }],
  'freshcart.testimonials': [{
    id: 'three-reviews',
    name: 'Three testimonials',
    description: 'Three customer quote cards with a star rating.',
    settings: { heading: 'What our customers say' },
    blocks: [
      { quote: 'Great quality and always fresh. My go-to grocery store.', author: 'Ayesha K.', role: 'Lahore' },
      { quote: 'Fast delivery and the best prices in town.', author: 'Bilal R.', role: 'Karachi' },
      { quote: 'Love the wide range of organic options.', author: 'Fatima S.', role: 'Islamabad' },
    ],
  }],
  'freshcart.app_download': [{
    id: 'app-band',
    name: 'App download band',
    description: 'A dark band with a heading, a line, store buttons and a phone photo.',
    settings: { heading: 'Shop on the go', style: 'dark' },
    blocks: [
      { title: 'App Store' }, { title: 'Google Play' },
    ],
  }],
  'freshcart.newsletter': [{
    id: 'newsletter',
    name: 'Newsletter band',
    description: 'A dark band with an email sign-up box.',
    settings: { heading: 'Stay in the loop', placeholder: 'Enter your email', ctaText: 'Subscribe' },
    blocks: [],
  }],
  'freshcart.blog_recipes': [{
    id: 'three-posts',
    name: 'Three articles',
    description: 'Three article cards (photo + title + text + link).',
    settings: { heading: 'From the blog' },
    blocks: [
      { title: '5 Easy Summer Recipes', text: 'Quick and healthy meals for the season.', ctaText: 'Read more' },
      { title: 'How to Store Fresh Produce', text: 'Tips to keep your vegetables fresh longer.', ctaText: 'Read more' },
      { title: 'The Benefits of Organic Food', text: 'Why organic is worth it.', ctaText: 'Read more' },
    ],
  }],
  'freshcart.stores': [{
    id: 'three-stores',
    name: 'Three stores',
    description: 'Three store cards (photo + name + address + phone).',
    settings: { heading: 'Stores in your area' },
    blocks: [
      { name: 'Downtown Store', address: '12 Main Street, Lahore', phone: '+92 42 111 000 111' },
      { name: 'Northside Store', address: '45 Garden Road, Karachi', phone: '+92 21 111 000 222' },
      { name: 'West End Store', address: '7 Hill Road, Islamabad', phone: '+92 51 111 000 333' },
    ],
  }],
  'freshcart.areas': [{
    id: 'areas',
    name: 'Delivery areas',
    description: 'A row of rounded chips listing your delivery areas.',
    settings: { heading: 'Areas we deliver to' },
    blocks: [
      { title: 'Lahore' }, { title: 'Karachi' }, { title: 'Islamabad' },
      { title: 'Rawalpindi' }, { title: 'Faisalabad' }, { title: 'Multan' },
      { title: 'Peshawar' }, { title: 'Quetta' },
    ],
  }],
};