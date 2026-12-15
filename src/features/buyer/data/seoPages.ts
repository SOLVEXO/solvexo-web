// Search landing pages ("shopify alternative pakistan", "pos software pakistan") and platform comparison pages
// (Solvexo vs Shopify, Webx, WooCommerce, Daraz, Dialboxx, EloShop) on www.solvexo.store. One list feeds the React page
// (SeoLandingPage.tsx), the head tags and sitemap (src/seo/publicPages), and the pre-built HTML with its FAQPage and
// breadcrumb structured data (src/seo/prerender). English only: these are searches from Pakistan.
//
// Rules for the copy: mention only real Solvexo features. Competitor facts are what their public pricing pages said on
// the date in `checked`; the page shows that date, and a claim we cannot check stays out. No invented statistics, no
// promises about third parties Solvexo does not integrate with. No React imports (the build config reads this file).
import type { BlogBlock } from './blogPosts';
import type { SellerFaq } from './sellerFaq';
import { WEBX_CHECKED, WEBX_PLANS } from './webxPrices';

export interface CompareRow {
  label: string;
  /** What Solvexo does. */
  solvexo: string;
  /** What the other platform does, as published on the date in `checked`. */
  other: string;
}

export interface CompareTable {
  /** The other platform's name as the column heading. */
  other: string;
  rows: CompareRow[];
  /** YYYY-MM-DD the other platform's public pages were read. Shown under the table. */
  checked: string;
  /** Where the other platform's facts come from (shown as plain text, not a link). */
  source: string;
}

export interface SeoPage {
  /** `/shopify-alternative-pakistan` or `/compare/solvexo-vs-shopify`. */
  path: string;
  kind: 'landing' | 'compare';
  /** Search title, 60 characters at most, with "Solvexo" in it. */
  title: string;
  /** Meta description, 120 to 158 characters. */
  description: string;
  /** The visible H1. */
  heading: string;
  /** One sentence under the heading. */
  intro: string;
  /** Short name for breadcrumbs and link lists ("Shopify alternative"). */
  shortName: string;
  body: BlogBlock[];
  table?: CompareTable;
  faq: SellerFaq[];
  /** Pages of this list the page links to at the end ("Also compare"). */
  related: string[];
  /** YYYY-MM-DD, the sitemap lastmod. */
  updated: string;
}

const UPDATED = '2026-12-13';
/** The day EloShop's pages on eloerp.net were read for its comparison. */
const ELOSHOP_CHECKED = '2026-12-15';

/** Webx's plan prices from competitor.ts, so the two pages never disagree. */
const webx = (key: keyof typeof WEBX_PLANS) => `Rs ${WEBX_PLANS[key].monthlyPKR.toLocaleString('en-US')}`;

const TRIAL: SellerFaq = {
  q: 'Can I try Solvexo before paying?',
  a: 'Yes. Every new store starts with a 7-day free trial and no card is needed. Sign up with Google, add products and share your store link. After the trial you choose Basic, Grow, Advanced or Enterprise.',
};
const COD: SellerFaq = {
  q: 'Does Solvexo charge commission on cash on delivery orders?',
  a: 'No. Solvexo takes no commission and no fee on cash on delivery, bank transfer or in-store sales. A third-party transaction fee applies only when a customer pays by card through a payment gateway, and the pricing page lists it for each plan.',
};
const MOVE: SellerFaq = {
  q: 'Can I move my existing products and customers to Solvexo?',
  a: 'Yes. Solvexo has built-in importers for Shopify and WooCommerce (WordPress) stores that bring over products, images, customers and orders. From any other platform you can upload a CSV of products, or ask our team to help with the move.',
};
const POS_FAQ: SellerFaq = {
  q: 'Does the POS work with the online store?',
  a: 'Yes. Solvexo POS and your online store share one stock count, one product list and one customer list. A sale at the counter reduces the stock shown online, and an online order shows up next to your shop sales in the same reports.',
};

const PRICING_LINK: BlogBlock = { type: 'p', text: 'The pricing page shows today\'s price of every Solvexo plan in rupees, with the limits of each plan side by side.' };

export const SEO_PAGES: SeoPage[] = [
  // ─── Keyword landing pages ───────────────────────────────────────────────────────────────────────────────────
  {
    path: '/shopify-alternative-pakistan',
    kind: 'landing',
    shortName: 'Shopify alternative',
    title: 'Shopify Alternative in Pakistan: Solvexo Store & POS',
    description: 'Looking for a Shopify alternative in Pakistan? Solvexo gives you an online store with cash on delivery, PKR pricing, local payments and a POS. 7 days free.',
    heading: 'The Shopify alternative built for Pakistan',
    intro: 'An online store with cash on delivery, delivery charges by city, rupee pricing and a POS for your shop, without dollar fees or foreign payment gateways.',
    related: ['/compare/solvexo-vs-shopify', '/compare/solvexo-vs-eloshop', '/best-ecommerce-platform-pakistan', '/ecommerce-website-cost-pakistan'],
    updated: UPDATED,
    body: [
      { type: 'h2', text: 'Why Pakistani sellers look for a Shopify alternative' },
      { type: 'p', text: 'Shopify is a good platform, but it was not built with Pakistan in mind. Its plans are billed in US dollars, Shopify Payments is not offered to stores based in Pakistan, and a third-party payment gateway means an extra transaction fee on every card order. Cash on delivery, which is how most Pakistani shoppers still pay, needs to be set up as a manual payment method, and delivery charges by city take extra apps.' },
      { type: 'h2', text: 'What Solvexo does differently' },
      { type: 'ul', items: [
        'Prices in Pakistani rupees, paid by card or bank transfer, with no dollar conversion on your bill.',
        'Cash on delivery and bank transfer at checkout from day one, with 0% commission on both.',
        'Delivery charges by city or zone, set up in minutes and shown at checkout.',
        'A POS for your shop counter that shares stock, products and customers with your online store.',
        'Share your store on WhatsApp, Facebook and Instagram; customers order on your own web address.',
        'A built-in Shopify importer that moves your products, images, customers and orders over.',
      ] },
      { type: 'h2', text: 'Moving from Shopify to Solvexo' },
      { type: 'ol', items: [
        'Create your Solvexo store (sign up with Google, no card needed).',
        'Open Settings, Move from Shopify, and connect your Shopify store.',
        'Choose what to import: products with images and variants, customers, orders.',
        'Check your products, set delivery charges and payment methods.',
        'Point your domain at Solvexo and switch your Shopify plan off.',
      ] },
      { type: 'tip', text: 'Keep your Shopify store open until your Solvexo store is live and you have placed a test order. The import can be run again, so you lose nothing by taking a few days.' },
      { type: 'h2', text: 'Who Solvexo is for' },
      { type: 'p', text: 'Shops, boutiques, clinics, brands and creators in Pakistan who want their own store, sell mostly within Pakistan, and want to run the shop counter and the website from one place. If most of your customers are abroad and pay in foreign currency, Shopify may still suit you better; the comparison page sets both out honestly.' },
      PRICING_LINK,
    ],
    faq: [
      { q: 'Is Solvexo cheaper than Shopify in Pakistan?', a: 'Solvexo plans are priced in rupees and start lower than Shopify\'s entry plan, and Solvexo charges no commission on cash on delivery or bank transfer orders. The pricing page shows today\'s rupee price of each plan; Shopify\'s prices are on shopify.com in US dollars.' },
      COD,
      MOVE,
      { q: 'Can I keep my domain when I leave Shopify?', a: 'Yes. Your Solvexo store gets its own web address, and you can connect the domain you already own from Settings, Domains.' },
      TRIAL,
    ],
  },
  {
    path: '/best-ecommerce-platform-pakistan',
    kind: 'landing',
    shortName: 'Ecommerce platforms in Pakistan',
    title: 'Best Ecommerce Platform in Pakistan (2026) | Solvexo',
    description: 'Choosing an ecommerce platform in Pakistan? What to check: COD, delivery by city, rupee pricing, POS and support. Solvexo vs Shopify, Webx and WooCommerce.',
    heading: 'How to choose an ecommerce platform in Pakistan',
    intro: 'The checks that matter for a store selling in Pakistan, and how Solvexo, Shopify, Webx, WooCommerce and Daraz measure up.',
    related: ['/compare/solvexo-vs-shopify', '/compare/solvexo-vs-webx', '/compare/solvexo-vs-woocommerce', '/compare/solvexo-vs-daraz'],
    updated: UPDATED,
    body: [
      { type: 'h2', text: 'Seven things to check before you choose' },
      { type: 'ol', items: [
        'Cash on delivery at checkout, without a plugin, and with no commission on it.',
        'Delivery charges by city or zone, shown to the customer before they order.',
        'Pricing in rupees, paid from a Pakistani card or by bank transfer.',
        'Local payment options for card payments, with the transaction fee stated clearly.',
        'A POS if you also sell from a shop, so stock is counted once.',
        'A way to bring your products and customers in from where they are now.',
        'Support that answers in your time zone, in English or Urdu.',
      ] },
      { type: 'h2', text: 'The main options' },
      { type: 'h3', text: 'Solvexo' },
      { type: 'p', text: 'A Pakistani store builder and POS in one. Cash on delivery, bank transfer and card payments, delivery charges by city, rupee pricing, a 7-day free trial with no card, and importers for Shopify and WooCommerce. Best for shops and brands that sell mostly in Pakistan and want the counter and the website in one system.' },
      { type: 'h3', text: 'Shopify' },
      { type: 'p', text: 'The best-known store builder worldwide, with a huge app store. Billed in US dollars, no Shopify Payments in Pakistan, and a third-party gateway fee on card orders. Best for brands selling mainly to customers abroad.' },
      { type: 'h3', text: 'Webx' },
      { type: 'p', text: 'A Pakistani store builder with rupee pricing and local payment options. Solvexo matches its plan limits and is priced below each matching Webx plan; the Webx comparison page has the numbers and the date they were checked.' },
      { type: 'h3', text: 'WooCommerce on WordPress' },
      { type: 'p', text: 'Free software that you host and maintain yourself. Flexible, but you pay for hosting, a developer and plugins, and you handle updates, backups and security. Best for people who already run WordPress and are comfortable maintaining it.' },
      { type: 'h3', text: 'Daraz' },
      { type: 'p', text: 'A marketplace rather than your own store: you list on Daraz, pay commission and fees on each sale, and compete on the same page as everyone else. Good for reach; it does not give you your own brand, customer list or web address.' },
      { type: 'h2', text: 'Our honest recommendation' },
      { type: 'p', text: 'If you sell in Pakistan, start with a platform that treats cash on delivery, city-wise delivery and rupee pricing as normal, not as add-ons. Then compare price and features for your size. Solvexo is built for exactly this, and every comparison page below says plainly who the other platform suits better.' },
      PRICING_LINK,
    ],
    faq: [
      { q: 'Which ecommerce platform is best for a small business in Pakistan?', a: 'For a small shop or brand selling within Pakistan, choose a platform with cash on delivery, delivery charges by city and rupee pricing built in. Solvexo offers all three plus a POS, with a 7-day free trial and no card needed to start.' },
      { q: 'Is Shopify available in Pakistan?', a: 'You can open a Shopify store from Pakistan, but Shopify Payments is not offered to Pakistan-based stores, so card payments go through a third-party gateway with an added transaction fee, and plans are billed in US dollars.' },
      { q: 'Do I need a developer to start an online store in Pakistan?', a: 'Not with Solvexo. You set up the store yourself, even from your phone, with ready-made themes and a live preview. User manuals in English and Urdu walk you through it.' },
      COD,
      TRIAL,
    ],
  },
  {
    path: '/pos-software-pakistan',
    kind: 'landing',
    shortName: 'POS software in Pakistan',
    title: 'POS Software in Pakistan: Solvexo POS for Shops & Online',
    description: 'POS software for shops in Pakistan: bill at the counter, track stock, record cash and card sales, and sell online from the same stock. In rupees, 7 days free.',
    heading: 'POS software for shops in Pakistan',
    intro: 'Bill customers at the counter, keep stock accurate, see daily sales, and sell the same products online from one system, priced in rupees.',
    related: ['/pos-for-retail-shops-pakistan', '/products/pos', '/products/inventory', '/online-store-pakistan'],
    updated: UPDATED,
    body: [
      { type: 'h2', text: 'What Solvexo POS does' },
      { type: 'ul', items: [
        'Billing at the counter: find products by name, SKU or barcode and take payment in a few taps.',
        'Cash, card and bank transfer sales recorded against the same customer list as your online store.',
        'Stock that updates with every sale, online or in the shop, with low-stock alerts.',
        'Daily, weekly and monthly sales reports by product, staff member and payment method.',
        'Staff accounts with their own permissions, so an assistant can bill without seeing your reports.',
        'Receipts with your own header and footer, printed at the counter.',
        'Discounts at the counter, and customer credit (khata) for regulars who pay later.',
      ] },
      { type: 'h2', text: 'One stock list for the shop and the website' },
      { type: 'p', text: 'Most POS software in Pakistan stops at the counter. Solvexo is a store builder and a POS together: the products you sell in the shop are the same products on your website, with one stock count. Sell the last piece at the counter and it goes out of stock online at once, so you never take an online order you cannot fill.' },
      { type: 'h2', text: 'Runs on the devices you have' },
      { type: 'p', text: 'Solvexo POS runs in the browser on a laptop or a tablet, and as the Solvexo POS app on Android, so you do not need to buy a special terminal. A standard receipt printer works when you want one.' },
      { type: 'h2', text: 'Set up in an afternoon' },
      { type: 'ol', items: [
        'Create your Solvexo account and add your products, or import them from a CSV, Shopify or WooCommerce.',
        'Open the POS on your counter device and sign in with your staff account.',
        'Bill your first customer and watch the stock update online.',
      ] },
      { type: 'tip', text: 'Start the POS before you build the website. Once your products and stock are in, the online store is the same catalogue with a theme on top.' },
      PRICING_LINK,
    ],
    faq: [
      { q: 'How much does POS software cost in Pakistan?', a: 'Solvexo POS is included in every Solvexo plan, with no separate licence per counter. Plans are priced in rupees and shown on the pricing page; every plan starts with a 7-day free trial.' },
      { q: 'Does Solvexo POS work offline?', a: 'Solvexo POS needs an internet connection so that stock and sales stay in sync with your online store. A mobile data connection is enough.' },
      { q: 'Can I print receipts?', a: 'Yes. Receipts print from the POS with your business name, address and your own header and footer text.' },
      POS_FAQ,
      TRIAL,
    ],
  },
  {
    path: '/pos-for-retail-shops-pakistan',
    kind: 'landing',
    shortName: 'POS for retail shops',
    title: 'POS for Retail Shops in Pakistan | Solvexo',
    description: 'A POS for retail shops in Pakistan: garments, mobile, cosmetics, grocery and pharmacy. Fast billing, stock, staff accounts, daily reports and an online store.',
    heading: 'A POS for retail shops in Pakistan',
    intro: 'Garment shops, mobile shops, cosmetics counters, grocery stores and pharmacies: bill fast, know your stock and see what sold today.',
    related: ['/pos-software-pakistan', '/solutions/retail', '/solutions/fashion', '/products/pos'],
    updated: UPDATED,
    body: [
      { type: 'h2', text: 'Built for the way shops in Pakistan work' },
      { type: 'ul', items: [
        'Cash is still most sales: cash, card and bank transfer are all one tap at billing.',
        'Products with sizes and colours (variants) for garments and shoes, with stock per variant and a barcode or SKU on each.',
        'Quick price overrides and discounts at the counter, recorded so you can see them later.',
        'A customer list with phone numbers, purchase history and loyalty points.',
        'Khata-style customer credit: record what a regular customer owes and collect later.',
        'Close the day with a report of sales by staff member and payment method.',
      ] },
      { type: 'h2', text: 'Stock you can trust' },
      { type: 'p', text: 'Every sale, return and new delivery changes the stock count, and you can see current stock and recent movements for any product. Low-stock alerts tell you what to reorder before it runs out.' },
      { type: 'h2', text: 'More than one shop or counter' },
      { type: 'p', text: 'Open the POS on as many devices as your plan allows, with a staff account for each person. Reports show each counter and each staff member separately, and the stock is one list for the whole business.' },
      { type: 'h2', text: 'Add an online store when you are ready' },
      { type: 'p', text: 'Your POS products are already an online catalogue. Turn the store on, pick a theme, set delivery charges by city, and share the link on WhatsApp and Instagram. Online and shop orders arrive in the same place and come out of the same stock.' },
      PRICING_LINK,
    ],
    faq: [
      { q: 'Which shops is Solvexo POS suited to?', a: 'Any retail counter: garments and shoes (with sizes and colours), mobile and electronics, cosmetics and skincare, grocery and general stores, pharmacies, bookshops, bakeries and more. Service businesses such as salons, clinics and gyms use it for their counter sales too.' },
      { q: 'Can my staff use the POS without seeing my reports?', a: 'Yes. Each staff member gets their own login with permissions you choose, so a cashier can bill and take payments without opening reports or settings.' },
      { q: 'Can I record customer credit (udhaar)?', a: 'Yes. Solvexo keeps a khata for each customer: record what they owe, take part payments, and see outstanding balances in one list.' },
      POS_FAQ,
      TRIAL,
    ],
  },
  {
    path: '/ecommerce-website-cost-pakistan',
    kind: 'landing',
    shortName: 'Ecommerce website cost',
    title: 'Ecommerce Website Cost in Pakistan (2026) | Solvexo',
    description: 'What an ecommerce website costs in Pakistan: custom development, WooCommerce hosting or a store builder like Solvexo. One-off and monthly costs, hidden fees.',
    heading: 'What does an ecommerce website cost in Pakistan?',
    intro: 'The three ways to get a store online, what each one really costs over a year, and the fees people forget to count.',
    related: ['/best-ecommerce-platform-pakistan', '/compare/solvexo-vs-woocommerce', '/pricing'],
    updated: UPDATED,
    body: [
      { type: 'h2', text: 'The three ways to get an ecommerce website' },
      { type: 'h3', text: '1. A custom-built website from a developer or agency' },
      { type: 'p', text: 'You pay a one-off development fee, then hosting, a domain, an SSL certificate and a maintenance retainer every year. Every change, from a new payment method to a new page, is a new quote. Quotes in Pakistan vary widely with the agency and the scope, so get at least three and ask what is included after launch.' },
      { type: 'h3', text: '2. WooCommerce on WordPress' },
      { type: 'p', text: 'The software is free. You still pay for hosting, a domain, a theme, the plugins that add cash on delivery rules, city-wise shipping, a POS and backups, and usually a developer to put it together and keep it updated. The ongoing cost is your time, or the developer\'s.' },
      { type: 'h3', text: '3. A store builder such as Solvexo' },
      { type: 'p', text: 'One monthly or yearly subscription in rupees that includes hosting, the themes, cash on delivery, delivery charges by city, card payments, the POS and updates. No developer is needed to start, and you can move up or down a plan as your sales change.' },
      { type: 'h2', text: 'Costs people forget to count' },
      { type: 'ul', items: [
        'Transaction fees on card payments: ask what percentage the gateway takes on each order.',
        'Commission on cash on delivery: some platforms and marketplaces take a cut. Solvexo takes none.',
        'Apps and plugins: on Shopify and WooCommerce, COD rules, city shipping and a POS are often paid extras.',
        'Currency: a dollar subscription costs more rupees every time the rate moves.',
        'Your own time: updates, backups and fixing a broken plugin are hours you do not spend selling.',
      ] },
      { type: 'h2', text: 'What Solvexo costs' },
      { type: 'p', text: 'Solvexo has four plans, Basic, Grow, Advanced and Enterprise, priced in rupees and shown on the pricing page with today\'s price. Every plan includes the store, the POS, cash on delivery and bank transfer with 0% commission, delivery charges by city, and hosting. You start with a 7-day free trial and no card.' },
      { type: 'tip', text: 'Work out the cost for a year, not a month, and include the fees per order at the number of orders you expect. A cheap plan with commission on every COD order can cost more than a dearer plan with none.' },
    ],
    faq: [
      { q: 'How much does an ecommerce website cost in Pakistan?', a: 'It depends on the route: a custom-built site is a one-off development fee plus yearly hosting and maintenance; WooCommerce is free software plus hosting, plugins and a developer; a store builder such as Solvexo is one rupee subscription that includes hosting, themes, payments and a POS. The Solvexo pricing page shows today\'s price of each plan.' },
      { q: 'Are there hidden fees on Solvexo?', a: 'No commission on cash on delivery, bank transfer or in-store sales, and no setup fee. The only per-order charge is the third-party gateway fee when a customer pays by card, and the pricing page lists it for each plan.' },
      { q: 'Do I need to buy hosting or a domain separately?', a: 'Hosting is included in every Solvexo plan and your store gets its own web address straight away. A custom domain is optional: buy one from any registrar and connect it from Settings, Domains.' },
      TRIAL,
    ],
  },
  {
    path: '/webx-alternative',
    kind: 'landing',
    shortName: 'Webx alternative',
    title: 'Webx Alternative: Solvexo Online Store & POS in Pakistan',
    description: 'Looking for a Webx alternative? Solvexo matches the plan limits for less, with cash on delivery, delivery by city, a POS and Shopify/WooCommerce importers.',
    heading: 'A Webx alternative with the POS built in',
    intro: 'Solvexo matches Webx\'s plan limits at a lower rupee price and adds a POS, a built-in importer and 0% commission on cash on delivery.',
    related: ['/compare/solvexo-vs-webx', '/pricing', '/pos-software-pakistan'],
    updated: UPDATED,
    body: [
      { type: 'h2', text: 'Why sellers compare Solvexo with Webx' },
      { type: 'p', text: 'Webx is one of the better-known Pakistani store builders, so it is a natural first choice. Sellers who look further usually want three things: a lower price for the same limits, a POS for the shop that uses the same stock as the website, and an easy way to move an existing store across.' },
      { type: 'h2', text: 'What you get with Solvexo' },
      { type: 'ul', items: [
        'Plan limits matched to Webx Lite, Business and Advanced, at a lower rupee price on each (see the comparison page for the numbers and the date we checked them).',
        'Solvexo POS included in every plan, sharing one stock list with the online store.',
        'Cash on delivery, bank transfer and card payments with 0% commission on COD and bank transfer.',
        'Delivery charges by city or zone, loyalty points, discounts and customer accounts.',
        'Importers for Shopify and WooCommerce, and CSV import for products from any other platform.',
        'A 7-day free trial with no card, and plans you can pay by card or bank transfer.',
      ] },
      { type: 'h2', text: 'Moving from Webx to Solvexo' },
      { type: 'ol', items: [
        'Export your products from Webx as a CSV.',
        'Create your Solvexo store and upload the CSV from Products, Import.',
        'Check images, prices and stock; set delivery charges and payment methods.',
        'Place a test order, then connect your domain from Settings, Domains.',
      ] },
      { type: 'p', text: 'If you would rather we did it, book a demo and our team will walk you through the move.' },
      PRICING_LINK,
    ],
    faq: [
      { q: 'Is Solvexo cheaper than Webx?', a: `On the day we checked (${WEBX_CHECKED}), every Solvexo plan was priced below the Webx plan with the same limits, and the pricing page shows the exact percentage against today's rupee price. Webx's prices come from webx.pk/pricing; check both before you decide.` },
      { q: 'Does Webx include a POS?', a: 'Solvexo includes its POS in every plan, sharing stock with the online store. Whether Webx offers a POS, and on which plans, is set out on its own site; we only compare what each platform publishes.' },
      MOVE,
      COD,
      TRIAL,
    ],
  },

  // ─── Comparison pages ────────────────────────────────────────────────────────────────────────────────────────
  {
    path: '/compare/solvexo-vs-shopify',
    kind: 'compare',
    shortName: 'Solvexo vs Shopify',
    title: 'Solvexo vs Shopify for Pakistan: Fees, COD, POS, Pricing',
    description: 'Solvexo vs Shopify for sellers in Pakistan: rupee vs dollar pricing, cash on delivery, payment gateways and fees, POS, delivery by city and who each suits.',
    heading: 'Solvexo vs Shopify',
    intro: 'An honest comparison for a store selling in Pakistan: what each platform charges, how it handles cash on delivery and card payments, and who should pick which.',
    related: ['/shopify-alternative-pakistan', '/compare/solvexo-vs-webx', '/compare/solvexo-vs-woocommerce'],
    updated: UPDATED,
    table: {
      other: 'Shopify',
      checked: UPDATED,
      source: 'shopify.com/pricing and Shopify\'s help pages on Shopify Payments availability',
      rows: [
        { label: 'Billing currency', solvexo: 'Pakistani rupees, by card or bank transfer', other: 'US dollars' },
        { label: 'Cash on delivery', solvexo: 'Built in at checkout, 0% commission', other: 'Set up as a manual payment method; no commission' },
        { label: 'Card payments', solvexo: 'Through a payment gateway; fee per plan on the pricing page', other: 'Shopify Payments not offered in Pakistan; third-party gateway plus Shopify\'s own transaction fee' },
        { label: 'Delivery charges by city', solvexo: 'Shipping zones with their own rates, built in', other: 'Shipping zones; city-level rules usually need an app' },
        { label: 'POS', solvexo: 'Included in every plan, same stock as the store', other: 'Shopify POS; the Pro version is a paid add-on' },
        { label: 'Themes and apps', solvexo: 'Ready-made themes included; features built in', other: 'Very large theme and app store; many apps are paid' },
        { label: 'Import from the other platform', solvexo: 'Built-in Shopify importer (products, customers, orders)', other: 'CSV import' },
        { label: 'Free trial', solvexo: '7 days, no card', other: 'Short trial, then a low introductory price' },
        { label: 'Support', solvexo: 'Pakistan-based, English and Urdu, WhatsApp and email', other: 'Global chat and email support' },
      ],
    },
    body: [
      { type: 'h2', text: 'Pricing' },
      { type: 'p', text: 'Shopify\'s plans are published in US dollars on shopify.com, so your rupee cost moves with the exchange rate, and card orders carry both the gateway\'s fee and Shopify\'s own transaction fee when you do not use Shopify Payments, which is not offered in Pakistan. Solvexo\'s plans are in rupees, include the POS and hosting, and charge no commission on cash on delivery or bank transfer. The Solvexo pricing page shows today\'s price of each plan.' },
      { type: 'h2', text: 'Selling in Pakistan' },
      { type: 'p', text: 'Both platforms can sell to Pakistani customers. The difference is what comes built in: Solvexo treats cash on delivery, bank transfer and city-wise delivery charges as the default, and gives you a Pakistani support team. On Shopify you reach the same result with manual payment methods and apps.' },
      { type: 'h2', text: 'Who should pick Shopify' },
      { type: 'p', text: 'Brands that sell mostly to customers outside Pakistan, need a specific Shopify app, or already run a large Shopify store with custom theme work. Shopify\'s ecosystem is bigger than anyone\'s.' },
      { type: 'h2', text: 'Who should pick Solvexo' },
      { type: 'p', text: 'Shops, brands and clinics that sell mostly within Pakistan, want rupee pricing with no commission on COD, and want the shop counter and the website in one system. The Shopify importer makes the move a few clicks.' },
    ],
    faq: [
      { q: 'Can I use Shopify Payments in Pakistan?', a: 'No. Shopify Payments is not offered to stores based in Pakistan, so card payments go through a third-party gateway, and Shopify adds its own transaction fee on top unless you are on a plan that waives it. Check Shopify\'s help pages for the current list of countries.' },
      { q: 'How do I move my Shopify store to Solvexo?', a: 'From Settings, Move from Shopify, connect your Shopify store and choose what to import: products with images and variants, customers and orders. You can run the import again before you switch your domain.' },
      COD,
      TRIAL,
    ],
  },
  {
    path: '/compare/solvexo-vs-webx',
    kind: 'compare',
    shortName: 'Solvexo vs Webx',
    title: 'Solvexo vs Webx: Prices, Plans, POS & Features Compared',
    description: 'Solvexo vs Webx for online stores in Pakistan: monthly prices of matching plans, cash on delivery, POS, importers and delivery by city, with the date checked.',
    heading: 'Solvexo vs Webx',
    intro: 'The two Pakistani store builders side by side: matching plans, prices in rupees, what is included, and who each one suits.',
    related: ['/webx-alternative', '/compare/solvexo-vs-shopify', '/pricing'],
    updated: UPDATED,
    table: {
      other: 'Webx',
      checked: WEBX_CHECKED,
      source: 'webx.pk/pricing',
      rows: [
        { label: 'Entry plan, monthly', solvexo: 'Basic: priced below Webx Lite (today\'s price on the pricing page)', other: `Lite: ${webx('basic')} per month` },
        { label: 'Mid plan, monthly', solvexo: 'Grow: priced below Webx Business', other: `Business: ${webx('grow')} per month` },
        { label: 'Top plan, monthly', solvexo: 'Advanced: priced below Webx Advanced', other: `Advanced: ${webx('advanced')} per month` },
        { label: 'Billing currency', solvexo: 'Pakistani rupees, by card or bank transfer', other: 'Pakistani rupees' },
        { label: 'Cash on delivery', solvexo: 'Built in, 0% commission', other: 'Available; see webx.pk for terms' },
        { label: 'POS', solvexo: 'Included in every plan, same stock as the store', other: 'See webx.pk for whether and on which plans' },
        { label: 'Import from Shopify or WooCommerce', solvexo: 'Built-in importers, plus CSV', other: 'CSV' },
        { label: 'Delivery charges by city', solvexo: 'Shipping zones with their own rates', other: 'Available; see webx.pk' },
        { label: 'Free trial', solvexo: '7 days, no card', other: 'See webx.pk' },
      ],
    },
    body: [
      { type: 'h2', text: 'Prices' },
      { type: 'p', text: `Webx publishes its prices in rupees on webx.pk/pricing; the figures in the table were read on ${WEBX_CHECKED}. Solvexo's rupee price depends on the exchange rate on the day, so the pricing page shows it live, next to the matching Webx plan and the percentage you save. If the rate ever moved so that a Solvexo plan was not cheaper, the comparison on the pricing page would disappear rather than show a wrong claim.` },
      { type: 'h2', text: 'What is included' },
      { type: 'p', text: 'Every Solvexo plan includes the online store, Solvexo POS with shared stock, cash on delivery and bank transfer with 0% commission, delivery charges by city, discounts, loyalty points, customer accounts and hosting. Plans differ in product and staff limits, which are matched to Webx\'s Lite, Business and Advanced plans so the comparison is like for like.' },
      { type: 'h2', text: 'Who should pick Webx' },
      { type: 'p', text: 'Sellers who already run a Webx store that works for them and do not need a POS or an importer. Switching has a cost in time even when the move is simple.' },
      { type: 'h2', text: 'Who should pick Solvexo' },
      { type: 'p', text: 'New stores that want the lower price for the same limits, shops that need the counter and the website on one stock list, and sellers moving from Shopify or WooCommerce who want a built-in importer.' },
    ],
    faq: [
      { q: 'How much cheaper is Solvexo than Webx?', a: `The pricing page shows the exact percentage against today's rupee price of each Solvexo plan, next to the matching Webx plan as published on ${WEBX_CHECKED}. We only show the comparison while Solvexo is cheaper on both monthly and yearly billing.` },
      { q: 'Can I move my Webx store to Solvexo?', a: 'Yes. Export your products from Webx as a CSV and upload it from Products, Import in Solvexo. Our team can help with the move if you book a demo.' },
      POS_FAQ,
      TRIAL,
    ],
  },
  {
    path: '/compare/solvexo-vs-woocommerce',
    kind: 'compare',
    shortName: 'Solvexo vs WooCommerce',
    title: 'Solvexo vs WooCommerce: Cost, Hosting, COD, POS Compared',
    description: 'Solvexo vs WooCommerce (WordPress) for a store in Pakistan: real yearly cost, hosting and maintenance, cash on delivery, delivery by city, POS and importer.',
    heading: 'Solvexo vs WooCommerce',
    intro: 'Free software you run yourself against a hosted store builder: what each one costs over a year, who does the maintenance, and how the move works.',
    related: ['/ecommerce-website-cost-pakistan', '/compare/solvexo-vs-shopify', '/blog'],
    updated: UPDATED,
    table: {
      other: 'WooCommerce',
      checked: UPDATED,
      source: 'woocommerce.com and wordpress.org',
      rows: [
        { label: 'Software cost', solvexo: 'Included in the plan', other: 'Free plugin on WordPress' },
        { label: 'Hosting, SSL, backups', solvexo: 'Included', other: 'You buy and manage hosting; SSL and backups depend on the host' },
        { label: 'Updates and security', solvexo: 'Done for you', other: 'You update WordPress, the theme and every plugin' },
        { label: 'Cash on delivery', solvexo: 'Built in, 0% commission', other: 'Built in; rules by city or amount need a plugin' },
        { label: 'Delivery charges by city', solvexo: 'Shipping zones with their own rates', other: 'Shipping zones; Pakistan city lists need a plugin' },
        { label: 'POS', solvexo: 'Included, same stock as the store', other: 'Third-party POS plugins, usually paid' },
        { label: 'Setup', solvexo: 'Yourself, from a phone or laptop', other: 'Usually a developer for theme, plugins and payments' },
        { label: 'Import from the other platform', solvexo: 'Built-in WooCommerce importer (products, images, customers, orders)', other: 'CSV import' },
        { label: 'Who fixes it when it breaks', solvexo: 'Solvexo support', other: 'You, your host or your developer' },
      ],
    },
    body: [
      { type: 'h2', text: 'The real cost' },
      { type: 'p', text: 'WooCommerce is free to download, and that is where the free part ends. Add hosting that can handle traffic, a theme, the plugins for city-wise shipping and COD rules, a POS plugin if you have a shop, and the developer who sets it up and comes back when an update breaks something. Solvexo is one rupee subscription that includes all of that, shown on the pricing page.' },
      { type: 'h2', text: 'Control versus convenience' },
      { type: 'p', text: 'With WooCommerce you own the server and can change anything, if you or your developer know how. With Solvexo you set up pages, themes, products, payments and delivery yourself in the dashboard, and a merchant API with webhooks is there when you need to connect another system.' },
      { type: 'h2', text: 'Who should pick WooCommerce' },
      { type: 'p', text: 'People who already run WordPress, enjoy maintaining it, and need a custom feature that no hosted platform offers. If you have a developer on hand and want full control of the server, WooCommerce gives you that.' },
      { type: 'h2', text: 'Who should pick Solvexo' },
      { type: 'p', text: 'Shop and brand owners who want to sell, not maintain a website. The built-in WooCommerce importer moves your products, images, customers and orders across, and the POS gives the shop counter the same stock as the website.' },
    ],
    faq: [
      { q: 'How do I move my WooCommerce store to Solvexo?', a: 'From Settings, Move from WordPress, connect your WooCommerce store with its API keys and choose what to import: products with images and variants, customers and orders. You can run the import again before switching your domain.' },
      { q: 'Is WooCommerce really free?', a: 'The plugin is free. Hosting, a domain, a theme, paid plugins for shipping rules and POS, and a developer\'s time are the real costs, and they continue every year.' },
      { q: 'Can I keep my WordPress blog?', a: 'Yes. Many sellers keep their WordPress site for articles and point the shop pages or a subdomain at their Solvexo store. Your Solvexo store has its own pages and can connect any domain or subdomain you own.' },
      TRIAL,
    ],
  },
  {
    path: '/compare/solvexo-vs-daraz',
    kind: 'compare',
    shortName: 'Solvexo vs Daraz',
    title: 'Solvexo vs Daraz: Your Own Store or a Marketplace?',
    description: 'Selling on Daraz or on your own store with Solvexo: commission and fees, customer data, branding, delivery, cash on delivery, and why many sellers do both.',
    heading: 'Solvexo vs Daraz',
    intro: 'A marketplace and your own store are different tools. Here is what each one gives you, what each one costs, and why many sellers run both.',
    related: ['/best-ecommerce-platform-pakistan', '/online-store-pakistan', '/compare/solvexo-vs-shopify'],
    updated: UPDATED,
    table: {
      other: 'Daraz',
      checked: UPDATED,
      source: 'Daraz seller help pages (Daraz University)',
      rows: [
        { label: 'What it is', solvexo: 'Your own branded store and POS', other: 'A marketplace where you list next to other sellers' },
        { label: 'Cost per sale', solvexo: 'No commission on COD, bank transfer or in-store sales', other: 'Commission by category plus payment and shipping fees on each order' },
        { label: 'Fixed cost', solvexo: 'A monthly or yearly plan in rupees', other: 'No listing fee' },
        { label: 'Customer list', solvexo: 'Yours: names, phone numbers, order history', other: 'Daraz\'s customers; limited contact with them' },
        { label: 'Branding and web address', solvexo: 'Your theme, your domain', other: 'A Daraz shop page' },
        { label: 'Reach', solvexo: 'The customers you bring from WhatsApp, Instagram, ads and search', other: 'Daraz\'s own traffic, shared with competitors' },
        { label: 'Delivery', solvexo: 'Your choice of courier, charges by city', other: 'Daraz logistics' },
        { label: 'POS for a shop', solvexo: 'Included', other: 'Not offered' },
      ],
    },
    body: [
      { type: 'h2', text: 'What Daraz gives you' },
      { type: 'p', text: 'Daraz brings shoppers who are already looking, handles delivery through its own logistics, and takes a commission on each order by category plus payment and shipping fees, published in its seller help pages. The customer belongs to Daraz, and your product sits next to every competitor selling the same thing.' },
      { type: 'h2', text: 'What your own store gives you' },
      { type: 'p', text: 'With Solvexo the store is yours: your brand, your domain, your prices, your customer list with phone numbers for WhatsApp follow-ups, and no commission on cash on delivery or bank transfer orders. You bring the traffic from Instagram, Facebook, WhatsApp groups, ads and Google, and you keep the margin.' },
      { type: 'h2', text: 'Why many sellers do both' },
      { type: 'p', text: 'Use Daraz for reach and new customers, and your own store for repeat orders, bundles, your full range and better margins. Put your store link on every parcel and every social post. Solvexo keeps shop, online and marketplace stock in one list when you record Daraz orders in it.' },
      { type: 'h2', text: 'Who should pick Daraz only' },
      { type: 'p', text: 'Sellers with one or two commodity products and no audience of their own yet, who want orders this week and can live with the commission.' },
      { type: 'h2', text: 'Who should pick Solvexo' },
      { type: 'p', text: 'Brands, boutiques and shops with their own following or a shop counter, who want to keep their customers and their margin. Start with the 7-day free trial and share your store link with the customers you already have.' },
    ],
    faq: [
      { q: 'Does Daraz charge commission?', a: 'Yes. Daraz charges a commission by product category plus payment and shipping fees on each order; the current rates are in Daraz\'s seller help pages. Solvexo charges no commission on cash on delivery, bank transfer or in-store sales.' },
      { q: 'Can I sell on Daraz and on my own Solvexo store at the same time?', a: 'Yes. Many sellers do. Keep the same product list in Solvexo, record your Daraz orders there, and your stock stays one count across the shop, the website and the marketplace.' },
      { q: 'How do customers find my own store?', a: 'Share the link on WhatsApp, Instagram and Facebook, print it on your parcels and receipts, run ads to it, and let Google index your product pages. Solvexo stores are built to be found in search.' },
      TRIAL,
    ],
  },
  {
    path: '/compare/solvexo-vs-dialboxx',
    kind: 'compare',
    shortName: 'Solvexo vs Dialboxx',
    title: 'Solvexo vs Dialboxx: Online Store Builders in Pakistan',
    description: 'Solvexo vs Dialboxx for sellers in Pakistan: what each platform includes, cash on delivery, POS, importers, delivery by city, pricing in rupees and support.',
    heading: 'Solvexo vs Dialboxx',
    intro: 'Two Pakistani store builders compared on what each one publishes: payments, POS, importers, delivery and pricing.',
    related: ['/compare/solvexo-vs-webx', '/best-ecommerce-platform-pakistan', '/pricing'],
    updated: UPDATED,
    table: {
      other: 'Dialboxx',
      checked: UPDATED,
      source: 'dialboxx.com',
      rows: [
        { label: 'Billing currency', solvexo: 'Pakistani rupees, by card or bank transfer', other: 'Pakistani rupees' },
        { label: 'Cash on delivery', solvexo: 'Built in, 0% commission', other: 'Available; see dialboxx.com for terms' },
        { label: 'POS', solvexo: 'Included in every plan, same stock as the store', other: 'See dialboxx.com for whether and on which plans' },
        { label: 'Import from Shopify or WooCommerce', solvexo: 'Built-in importers, plus CSV', other: 'See dialboxx.com' },
        { label: 'Delivery charges by city', solvexo: 'Shipping zones with their own rates', other: 'Available; see dialboxx.com' },
        { label: 'Loyalty, discounts, customer accounts', solvexo: 'Included', other: 'See dialboxx.com' },
        { label: 'Merchant API and webhooks', solvexo: 'Included (REST API, signed webhooks)', other: 'See dialboxx.com' },
        { label: 'Free trial', solvexo: '7 days, no card', other: 'See dialboxx.com' },
      ],
    },
    body: [
      { type: 'h2', text: 'How to read this comparison' },
      { type: 'p', text: 'We compare only what each platform publishes. Where Dialboxx\'s site does not state something plainly, the table says so rather than guessing, and the right move is to ask them directly before you decide.' },
      { type: 'h2', text: 'What every Solvexo plan includes' },
      { type: 'ul', items: [
        'Online store with ready-made themes and a live desktop and mobile preview.',
        'Solvexo POS sharing one stock list with the website.',
        'Cash on delivery, bank transfer and card payments, with 0% commission on COD and bank transfer.',
        'Delivery charges by city or zone, discounts, loyalty points and customer accounts.',
        'Importers for Shopify and WooCommerce, CSV import, a merchant API and webhooks.',
        'Hosting, your own web address, custom domains and support in English and Urdu.',
      ] },
      { type: 'h2', text: 'Who should pick Dialboxx' },
      { type: 'p', text: 'Sellers already on Dialboxx with a store that works, or those who need a specific feature Dialboxx advertises that is not on this list.' },
      { type: 'h2', text: 'Who should pick Solvexo' },
      { type: 'p', text: 'Shops that want the counter and the website on one stock list, sellers moving from Shopify or WooCommerce, and anyone who wants rupee pricing with no commission on cash on delivery. Start the 7-day trial and compare for yourself.' },
    ],
    faq: [
      { q: 'Which is cheaper, Solvexo or Dialboxx?', a: 'Solvexo\'s plans and today\'s rupee prices are on the pricing page. Dialboxx publishes its own prices on dialboxx.com. Compare the plan with the product and staff limits you need, and count any per-order fees.' },
      MOVE,
      POS_FAQ,
      TRIAL,
    ],
  },
  {
    path: '/compare/solvexo-vs-eloshop',
    kind: 'compare',
    shortName: 'Solvexo vs EloShop',
    title: 'Solvexo vs EloShop: Online Store Platforms in Pakistan',
    description: 'Solvexo vs EloShop for sellers in Pakistan: published prices, free trial, POS, cash on delivery, importers and when an ERP-based store is worth it.',
    heading: 'Solvexo vs EloShop',
    intro: 'A store builder with POS against an online store built into an ERP, compared on what each one publishes.',
    related: ['/shopify-alternative-pakistan', '/compare/solvexo-vs-shopify', '/pricing'],
    updated: ELOSHOP_CHECKED,
    table: {
      other: 'EloShop',
      checked: ELOSHOP_CHECKED,
      source: 'eloerp.net (EloShop and pricing pages)',
      rows: [
        { label: 'What it is', solvexo: 'Online store and POS in one platform', other: 'The online store built into EloERP, a cloud ERP and POS' },
        { label: 'Prices', solvexo: 'Published in rupees on the pricing page', other: 'On request (get a quote)' },
        { label: 'Billing', solvexo: 'Monthly or yearly', other: 'Yearly, or monthly on request; the AI is a per-store add-on' },
        { label: 'Free trial', solvexo: '7 days, no card', other: '14 days, no card' },
        { label: 'Cash on delivery', solvexo: 'Built in, 0% commission', other: 'Built in, with order confirmation on WhatsApp' },
        { label: 'POS', solvexo: 'Included in every plan, same stock as the store', other: 'Point of Sale in every EloERP plan' },
        { label: 'Import', solvexo: 'Built-in Shopify and WooCommerce importers, plus CSV', other: 'Import from Shopify, WooCommerce and Daraz, plus CSV' },
        { label: 'Delivery charges by city', solvexo: 'Shipping zones with their own rates', other: 'Courier rules, with couriers such as TCS, Leopards and M&P connected' },
        { label: 'FBR digital invoicing', solvexo: 'Not included', other: 'Built into every plan' },
        { label: 'Merchant API and webhooks', solvexo: 'Included (REST API, signed webhooks)', other: 'See eloerp.net' },
      ],
    },
    body: [
      { type: 'h2', text: 'How to read this comparison' },
      { type: 'p', text: `The EloShop column is what eloerp.net said on ${ELOSHOP_CHECKED}. EloShop does not publish its prices, so this page compares what each platform includes, not what it costs. Ask EloERP for a quote for your business before you decide.` },
      { type: 'h2', text: 'Two different kinds of product' },
      { type: 'p', text: 'EloShop is part of EloERP: the store runs on the ERP\'s stock, price lists and accounts, next to modules for purchasing, accounting, payroll and FBR invoicing. Solvexo is an online store and POS made for shops that want to sell online and at the counter without running an ERP. Which one fits depends less on the feature list than on how much of your business you want in one system.' },
      { type: 'h2', text: 'What every Solvexo plan includes' },
      { type: 'ul', items: [
        'Online store with ready-made themes and a live desktop and mobile preview.',
        'Solvexo POS sharing one stock list with the website.',
        'Cash on delivery, bank transfer and card payments, with 0% commission on COD and bank transfer.',
        'Delivery charges by city or zone, discounts, loyalty points and customer accounts.',
        'Importers for Shopify and WooCommerce, CSV import, a merchant API and webhooks.',
        'Hosting, your own web address, custom domains and support in English and Urdu.',
      ] },
      { type: 'h2', text: 'Who should pick EloShop' },
      { type: 'p', text: 'Businesses that already run EloERP, or want a full ERP with accounting, payroll and purchasing anyway. Sellers who need FBR digital invoicing on every sale, want courier booking and COD confirmation on WhatsApp built in, or sell on Daraz and want it synced from one catalogue.' },
      { type: 'h2', text: 'Who should pick Solvexo' },
      { type: 'p', text: 'Shops and brands that want a store and a POS on one stock list without buying an ERP, want to see the price before they talk to sales, and prefer to pay month by month. Sellers moving from Shopify or WooCommerce can bring products, customers and orders over with the built-in importers. Start the 7-day trial and compare for yourself.' },
      PRICING_LINK,
    ],
    faq: [
      { q: 'Which is cheaper, Solvexo or EloShop?', a: 'Solvexo\'s plans and today\'s rupee prices are on the pricing page. EloShop\'s prices are on request: EloERP is billed yearly, or monthly on request, and its AI features are a separate per-store add-on. Ask EloERP for a quote and compare it with the Solvexo plan that has the limits you need.' },
      { q: 'Do I need an ERP to sell online?', a: 'Not for most shops. Solvexo keeps stock, orders, customers and sales reports for both your website and your counter. An ERP earns its place when you also need full accounts, payroll, purchasing across branches or FBR invoicing in the same system.' },
      MOVE,
      POS_FAQ,
      TRIAL,
    ],
  },
];

export const SEO_LANDING_PAGES = SEO_PAGES.filter(p => p.kind === 'landing');
export const COMPARE_PAGES = SEO_PAGES.filter(p => p.kind === 'compare');

export function getSeoPage(path: string): SeoPage | undefined {
  return SEO_PAGES.find(p => p.path === path);
}
