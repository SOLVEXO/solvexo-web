// Solvexo's own blog (www.solvexo.store/blog). Articles live here as data, like platformProducts.ts, so they are
// part of the pre-built pages, the sitemap and the structured data without any API. Rules for new articles:
// mention only features Solvexo really has (see platformProducts.ts), no invented statistics, no promises about
// third-party services Solvexo does not integrate with.
import type { StockPhotoKey } from '../../../assets/stockPhotos';

export type BlogBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'tip'; text: string };

export interface BlogPost {
  slug: string;
  title: string;
  /** Shorter title for search results when `title` + " | Solvexo" would pass 60 characters (Google cuts it). */
  seoTitle?: string;
  /** Search result description: 120–160 characters. */
  description: string;
  /** ISO date. */
  published: string;
  updated?: string;
  category: 'Getting started' | 'Selling online' | 'In-store selling' | 'Orders & delivery';
  readMinutes: number;
  image: StockPhotoKey;
  /** Product pages to suggest at the end (platformProducts slugs). */
  related: string[];
  body: BlogBlock[];
}

export const BLOG_AUTHOR = 'Solvexo Team';

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'shopify-payments-pakistan-what-to-do-instead',
    title: 'Shopify Payments Is Not Available in Pakistan: What Sellers Can Do Instead',
    seoTitle: 'Shopify Payments in Pakistan: What to Do Instead',
    description: 'Shopify Payments is not offered to stores in Pakistan. What that means for fees, the options Pakistani sellers have for cards and COD, and what Solvexo does.',
    published: '2026-12-13',
    category: 'Selling online',
    readMinutes: 6,
    image: 'watch',
    related: ['payments', 'checkout', 'store-builder'],
    body: [
      { type: 'p', text: 'If you have opened a Shopify store from Pakistan, you have met the problem already: Shopify Payments, the built-in way to take card payments, is not offered to stores based in Pakistan. This guide explains what that means for your costs, what your options are, and how a Pakistan-first platform avoids the problem altogether.' },
      { type: 'h2', text: 'What not having Shopify Payments means' },
      { type: 'ul', items: [
        'Card payments need a third-party gateway, which has its own per-order fee.',
        'Shopify adds its own transaction fee on orders paid through a third-party gateway, unless your plan waives it. The current percentages are on shopify.com/pricing.',
        'Your plan is billed in US dollars, so your rupee cost changes with the exchange rate.',
        'Cash on delivery works, but as a manual payment method you set up yourself.',
      ] },
      { type: 'h2', text: 'Your options on Shopify' },
      { type: 'ol', items: [
        'Connect a gateway that supports Pakistani merchants and accept both fees as a cost of selling.',
        'Lean on cash on delivery and bank transfer, which carry no gateway fee, and confirm orders on WhatsApp.',
        'Move to a platform built for Pakistan, where rupee pricing, COD and bank transfer are the defaults.',
      ] },
      { type: 'h2', text: 'How Solvexo handles payments in Pakistan' },
      { type: 'p', text: 'Solvexo was built for sellers in Pakistan, so the payment methods your customers actually use are built in. Cash on delivery and bank transfer are available at checkout with 0% commission. Card payments go through a payment gateway with a single transaction fee that the pricing page lists for each plan, and there is no extra platform fee on top. Your plan itself is priced in rupees, and you can pay for it by card or bank transfer.' },
      { type: 'h2', text: 'Moving your Shopify store' },
      { type: 'p', text: 'Solvexo has a built-in Shopify importer in Settings, Move from Shopify. Connect your Shopify store, choose products, customers and orders, and run the import. Keep Shopify open until your Solvexo store has taken a test order, then connect your domain and close the old plan.' },
      { type: 'tip', text: 'Whichever platform you use, show the total price including delivery on the product page. Most refused COD parcels come from a surprise at the door.' },
    ],
  },
  {
    slug: 'daraz-commission-vs-your-own-online-store',
    title: 'Daraz Commission vs Your Own Online Store: Which Earns More?',
    seoTitle: 'Daraz Commission vs Your Own Store',
    description: 'What selling on Daraz costs per order, what your own store costs per month, and a simple way to work out which earns more at your number of orders.',
    published: '2026-12-12',
    category: 'Selling online',
    readMinutes: 6,
    image: 'headphones',
    related: ['store-builder', 'orders-customers', 'discounts'],
    body: [
      { type: 'p', text: 'Daraz brings customers; your own store keeps the margin. Most Pakistani sellers end up asking which is better, and the honest answer is that it depends on your numbers. Here is how to work them out.' },
      { type: 'h2', text: 'What Daraz costs you' },
      { type: 'p', text: 'Daraz charges a commission on each order that depends on the product category, plus a payment fee and shipping charges. The current rates are published in Daraz\'s seller help pages, and they change, so check them for your category. There is no monthly fee, which is why a Daraz shop costs nothing while it sells nothing.' },
      { type: 'h2', text: 'What your own store costs you' },
      { type: 'p', text: 'A store builder such as Solvexo is a fixed monthly or yearly plan in rupees, with no commission on cash on delivery or bank transfer orders. The only per-order charge is the gateway fee when a customer pays by card. You pay the plan whether you sell one order or a thousand.' },
      { type: 'h2', text: 'The simple sum' },
      { type: 'ol', items: [
        'Take your average order value and your expected orders per month.',
        'Daraz: multiply orders by order value by the commission and fees for your category.',
        'Own store: the monthly plan, plus the card fee only on orders paid by card.',
        'Compare the two totals. The more you sell, the more a fixed plan wins.',
      ] },
      { type: 'h2', text: 'What the sum leaves out' },
      { type: 'ul', items: [
        'On Daraz, the customer is Daraz\'s. On your store, you have their phone number for the next launch.',
        'Daraz puts your product next to every competitor selling the same thing. Your store shows only you.',
        'Your store needs you to bring traffic: WhatsApp, Instagram, parcels, ads and Google.',
      ] },
      { type: 'h2', text: 'Why many sellers do both' },
      { type: 'p', text: 'Use Daraz to find new customers and your own store to keep them. Put your store link on every parcel and post, offer a small discount for ordering direct, and keep one product and stock list in Solvexo so you never oversell. Our Solvexo vs Daraz comparison sets the two side by side.' },
    ],
  },
  {
    slug: 'move-from-webx-to-solvexo',
    title: 'How to Move Your Store from Webx to Solvexo',
    seoTitle: 'Move Your Store from Webx to Solvexo',
    description: 'Moving an online store from Webx to Solvexo step by step: export products, import by CSV, set delivery and payments, test an order and connect your domain.',
    published: '2026-12-12',
    category: 'Getting started',
    readMinutes: 5,
    image: 'deskPlant',
    related: ['store-builder', 'domains', 'shipping'],
    body: [
      { type: 'p', text: 'Moving a store sounds like a week of work. With a product export and an afternoon, it is not. This guide walks through moving from Webx to Solvexo without losing products, images or your web address.' },
      { type: 'h2', text: 'Before you start' },
      { type: 'ul', items: [
        'Keep your Webx store running until the new one has taken a test order.',
        'Note your delivery charges by city and your payment methods; you will set them up again.',
        'Have your domain registrar login ready if you use your own domain.',
      ] },
      { type: 'h2', text: 'Step 1: Export your products from Webx' },
      { type: 'p', text: 'Export your product list from Webx as a CSV file. Check that it includes names, prices, stock, images and variants such as sizes and colours.' },
      { type: 'h2', text: 'Step 2: Create your Solvexo store' },
      { type: 'p', text: 'Sign up with Google, no card needed, and name your store. Pick a theme; you can change it later with a live preview of the desktop and mobile view.' },
      { type: 'h2', text: 'Step 3: Import the CSV' },
      { type: 'p', text: 'Open Products, Import, and upload the file. Map the columns to Solvexo fields, run the import, and check a handful of products for prices, stock and images.' },
      { type: 'h2', text: 'Step 4: Delivery and payments' },
      { type: 'p', text: 'Set up shipping zones with a rate for each city or area, and turn on cash on delivery, bank transfer and card payments. Set your bank details for transfers.' },
      { type: 'h2', text: 'Step 5: Test, then switch the domain' },
      { type: 'p', text: 'Place a test order from your phone and walk it through to delivered. Then connect your domain from Settings, Domains, following the on-screen DNS steps, and close the Webx plan once the domain resolves to Solvexo.' },
      { type: 'tip', text: 'Tell regular customers on WhatsApp that the store has a new look and the same link. Orders they place during the switch are not lost if both stores stay open for a day.' },
    ],
  },
  {
    slug: 'move-from-shopify-to-solvexo',
    title: 'How to Move Your Store from Shopify to Solvexo',
    seoTitle: 'Move Your Store from Shopify to Solvexo',
    description: 'Use Solvexo\'s built-in Shopify importer to move products, images, variants, customers and orders, then set up COD, delivery by city and your domain.',
    published: '2026-12-11',
    category: 'Getting started',
    readMinutes: 6,
    image: 'sneakers',
    related: ['store-builder', 'payments', 'domains'],
    body: [
      { type: 'p', text: 'Solvexo has a built-in importer for Shopify, so most of the move is choosing what to bring over and pressing one button. Here is the whole process, including the parts the importer cannot do for you.' },
      { type: 'h2', text: 'What the importer brings over' },
      { type: 'ul', items: [
        'Products with images, descriptions, prices, stock and variants (sizes, colours).',
        'Collections, so your categories arrive with the products.',
        'Customers with their contact details.',
        'Orders, so your history and customer purchase records come with you.',
      ] },
      { type: 'h2', text: 'Step by step' },
      { type: 'ol', items: [
        'Create your Solvexo store (sign up with Google, no card needed).',
        'Open Settings, Move from Shopify, and connect your Shopify store.',
        'Tick products, customers and orders, and start the import. Big catalogues run in the background.',
        'Check a few products, then set shipping zones with a rate per city and turn on cash on delivery, bank transfer and card payments.',
        'Pick a theme and arrange your home page with the live preview.',
        'Place a test order, then connect your domain from Settings, Domains.',
        'Close your Shopify plan once the domain points at Solvexo.',
      ] },
      { type: 'h2', text: 'What to set up yourself' },
      { type: 'p', text: 'Discount codes, loyalty rewards, your policy pages and any apps you relied on. Most of the common ones, such as city-wise delivery charges, a POS and customer accounts, are built into Solvexo, so check the products pages before you look for a replacement.' },
      { type: 'h2', text: 'What changes for your customers' },
      { type: 'p', text: 'They see the same products at the same link, now with cash on delivery and bank transfer at checkout, prices in rupees and delivery charges by city. If your checkout used to send card payments through a third-party gateway with Shopify\'s own fee on top, that fee is gone.' },
      { type: 'tip', text: 'Run the import once as a trial, look around, and run it again just before you switch, so the last few days of orders come across too.' },
    ],
  },
  {
    slug: 'move-from-woocommerce-to-solvexo',
    title: 'How to Move from WooCommerce (WordPress) to Solvexo',
    seoTitle: 'Move from WooCommerce to Solvexo',
    description: 'Move your WooCommerce store to Solvexo with the built-in WordPress importer: products, images, customers and orders. Then what to do with WordPress.',
    published: '2026-12-11',
    category: 'Getting started',
    readMinutes: 6,
    image: 'homeInterior',
    related: ['store-builder', 'inventory', 'domains'],
    body: [
      { type: 'p', text: 'WooCommerce stores usually move for one reason: the owner is tired of updates, plugins and hosting bills. Solvexo has a built-in WordPress importer, so the move itself is the easy part. This guide covers the import and what to do with the WordPress site afterwards.' },
      { type: 'h2', text: 'Step 1: Get WooCommerce API keys' },
      { type: 'p', text: 'In WordPress, open WooCommerce, Settings, Advanced, REST API, and add a key with read access. You will paste the key and secret into Solvexo; they are stored encrypted and used only for the import.' },
      { type: 'h2', text: 'Step 2: Connect and import' },
      { type: 'ol', items: [
        'Create your Solvexo store and open Settings, Move from WordPress.',
        'Enter your site address and the API key and secret.',
        'Choose products, customers and orders, and start the import. Images are copied across.',
        'Check a few products for prices, stock, images and variants.',
      ] },
      { type: 'h2', text: 'Step 3: Replace the plugins' },
      { type: 'p', text: 'Most of what you bolted on with plugins is built into Solvexo: cash on delivery, delivery charges by city through shipping zones, discount codes, customer accounts, a POS and low-stock alerts. Set them up from the dashboard rather than looking for a plugin.' },
      { type: 'h2', text: 'Step 4: Decide what to do with WordPress' },
      { type: 'ul', items: [
        'Keep it for your blog and point your shop links, or a subdomain such as shop.yourdomain.com, at Solvexo.',
        'Or move everything: connect your main domain to Solvexo from Settings, Domains, and let the hosting plan lapse.',
      ] },
      { type: 'h2', text: 'Step 5: Test and switch' },
      { type: 'p', text: 'Place a test order, then switch the domain. Keep the WordPress site reachable for a few days in case you need to check something, then take it down or keep it as a blog.' },
      { type: 'tip', text: 'Export your WooCommerce orders to CSV as a backup before you change hosting, even though the import brings them across.' },
    ],
  },
  {
    slug: 'ecommerce-platform-fees-pakistan-explained',
    title: 'Ecommerce Platform Fees in Pakistan Explained: Commission, Gateway and Plan Costs',
    seoTitle: 'Ecommerce Platform Fees in Pakistan Explained',
    description: 'The four kinds of fee an online store pays in Pakistan, which platforms charge which, how to compare the real cost per order, and what Solvexo charges.',
    published: '2026-12-10',
    category: 'Selling online',
    readMinutes: 5,
    image: 'coffeeShop',
    related: ['payments', 'checkout', 'analytics'],
    body: [
      { type: 'p', text: 'Platform pricing pages are written to look cheap. The fees that matter show up per order, and they are easy to miss. Here are the four kinds, and how to add them up.' },
      { type: 'h2', text: '1. The plan' },
      { type: 'p', text: 'A monthly or yearly subscription. Check the currency: a dollar plan costs more rupees whenever the rate moves. Solvexo plans are in rupees and include the store, the POS and hosting.' },
      { type: 'h2', text: '2. Commission on sales' },
      { type: 'p', text: 'Marketplaces such as Daraz take a percentage of every order. Some store builders take a cut of cash on delivery orders too. Solvexo takes no commission on cash on delivery, bank transfer or in-store sales.' },
      { type: 'h2', text: '3. Payment gateway fees' },
      { type: 'p', text: 'When a customer pays by card, the gateway keeps a percentage. On some platforms the platform adds its own transaction fee on top of the gateway\'s. Solvexo charges only the gateway fee, which the pricing page lists for each plan, lower on bigger plans.' },
      { type: 'h2', text: '4. Apps, plugins and add-ons' },
      { type: 'p', text: 'City-wise delivery charges, a POS, customer accounts and loyalty are paid extras on some platforms. On Solvexo they are included.' },
      { type: 'h2', text: 'How to compare properly' },
      { type: 'ol', items: [
        'Write down your expected orders per month, average order value, and the share paid by card.',
        'For each platform, add the plan, commission on all orders, gateway fees on card orders, and the add-ons you need.',
        'Divide by the number of orders to get a cost per order. That is the number to compare.',
      ] },
      { type: 'tip', text: 'Do the sum at three sizes: this month, three times this month, and ten times. The cheapest platform at ten orders is rarely the cheapest at a hundred.' },
    ],
  },
  {
    slug: 'pos-and-online-store-one-stock',
    title: 'Why Your Shop POS and Online Store Should Share One Stock List',
    seoTitle: 'POS and Online Store on One Stock List',
    description: 'Overselling, double entry and two sets of reports: what happens when the shop and the website run on separate systems, and how one shared stock list fixes it.',
    published: '2026-12-10',
    category: 'In-store selling',
    readMinutes: 5,
    image: 'smallCafeCounter',
    related: ['pos', 'inventory', 'orders-customers'],
    body: [
      { type: 'p', text: 'Many shops in Pakistan run the counter on one POS and the website on another platform, and update the stock between them by hand, if at all. This is the quiet reason behind cancelled online orders, wrong reorders and a nightly spreadsheet.' },
      { type: 'h2', text: 'What goes wrong with two systems' },
      { type: 'ul', items: [
        'Overselling: the last piece sells at the counter and an online order for it arrives an hour later.',
        'Double entry: every new delivery is typed in twice, and every price change too.',
        'Two reports: you never see which products sell best overall, only in each place.',
        'Two customer lists: a walk-in customer and an online customer are the same person, but neither system knows it.',
      ] },
      { type: 'h2', text: 'What one stock list changes' },
      { type: 'p', text: 'In Solvexo, the POS and the online store are the same system. A sale at the counter reduces the stock shown on the website at once. A new delivery is entered once. Reports show counter and online sales together, by product, staff member and payment method, and a customer has one record whether they bought in the shop or online.' },
      { type: 'h2', text: 'Setting it up' },
      { type: 'ol', items: [
        'Add your products once, with barcodes or SKUs and stock per variant.',
        'Open the POS on your counter device with a staff account.',
        'Turn the online store on and share the link. Both now sell from the same count.',
        'Use low-stock alerts to reorder before either channel runs out.',
      ] },
      { type: 'tip', text: 'Count your stock once before you start and enter the real numbers. A shared stock list is only as good as its opening count.' },
    ],
  },
  {
    slug: 'sell-online-without-a-developer-pakistan',
    title: 'How to Sell Online in Pakistan Without Hiring a Developer',
    seoTitle: 'Sell Online in Pakistan Without a Developer',
    description: 'You do not need a developer to start an online store in Pakistan. What a store builder does for you, what you still decide, and a first-week plan to go live.',
    published: '2026-12-09',
    category: 'Getting started',
    readMinutes: 5,
    image: 'cameraGear',
    related: ['store-builder', 'shipping', 'checkout'],
    body: [
      { type: 'p', text: 'The first quote from a web developer is often what stops a shop from going online. You do not need one. A store builder gives you the website, the checkout, the payments and the hosting; your job is the products, the prices and the customers.' },
      { type: 'h2', text: 'What a store builder does for you' },
      { type: 'ul', items: [
        'A ready-made store with themes you can change with a live desktop and mobile preview.',
        'Checkout with cash on delivery, bank transfer and card payments.',
        'Delivery charges by city, discount codes and customer accounts.',
        'Hosting, security updates and a web address of your own.',
      ] },
      { type: 'h2', text: 'What you still decide' },
      { type: 'ul', items: [
        'Your product photos and descriptions. Phone photos in daylight on a plain background work.',
        'Your prices and delivery charges, shown in full before the customer orders.',
        'Which cities you deliver to and which courier you use.',
        'How you will tell people: WhatsApp groups, Instagram, Facebook, parcels and your shop counter.',
      ] },
      { type: 'h2', text: 'A first-week plan' },
      { type: 'ol', items: [
        'Day 1: sign up on Solvexo with Google, name the store, pick a theme.',
        'Day 2 and 3: add your 20 best products with photos, prices and stock.',
        'Day 4: set shipping zones and turn on cash on delivery and bank transfer.',
        'Day 5: place a test order from your own phone and fix anything confusing.',
        'Day 6: share the link with your regular customers on WhatsApp.',
        'Day 7: look at your first orders and add the products people asked for.',
      ] },
      { type: 'tip', text: 'The user manuals in English and Urdu on the manuals page walk through every screen with real screenshots, if you get stuck.' },
    ],
  },
  {
    slug: 'how-to-start-an-online-store-in-pakistan',
    title: 'How to Start an Online Store in Pakistan: A Step-by-Step Guide',
    seoTitle: 'Start an Online Store in Pakistan: Step-by-Step',
    description: 'A practical, step-by-step guide to starting your own online store in Pakistan: products, pricing, delivery, cash on delivery and getting your first orders.',
    published: '2026-11-09',
    category: 'Getting started',
    readMinutes: 7,
    image: 'workspaceLaptop',
    related: ['store-builder', 'checkout', 'shipping'],
    body: [
      { type: 'p', text: 'More and more Pakistani shoppers buy online, and you no longer need a developer or a big budget to sell to them. Whether you make clothes at home, run a shop in a market or want to turn a hobby into income, your own online store gives you a place on the internet that belongs to you. This guide walks through the steps, from deciding what to sell to taking your first orders.' },
      { type: 'h2', text: '1. Decide what you will sell and who will buy it' },
      { type: 'p', text: 'Start narrow. A store that sells "unstitched lawn suits for working women" is easier to grow than one that sells "everything". A clear focus makes your product photos, prices and social media posts easier, and it helps customers remember you.' },
      { type: 'ul', items: [
        'List 10 to 30 products you can reliably keep in stock.',
        'Know your cost for each one: the product, packaging and delivery.',
        'Look at what similar sellers charge, then decide where you sit: cheaper, better quality, or faster delivery.',
      ] },
      { type: 'h2', text: '2. Choose your store name and web address' },
      { type: 'p', text: 'Pick a name that is short, easy to spell and easy to say on a phone call. Check that it is free on Instagram and Facebook too, so customers find the same name everywhere. On Solvexo every store gets its own address on solvexo.store straight away, and on plans that include it you can connect a domain you already own, for example yourbrand.pk.' },
      { type: 'h2', text: '3. Build the store' },
      { type: 'p', text: 'With a store builder you choose a theme, add your logo and colours, and arrange the sections of your home page: a banner, featured products, reviews and FAQs. You do not need to write code. Check the store on your phone, because most of your customers will see it there first.' },
      { type: 'tip', text: 'Use your best three products in the banner and featured section. Visitors decide in seconds whether to keep scrolling.' },
      { type: 'h2', text: '4. Add products the right way' },
      { type: 'p', text: 'Good product pages sell. For each product add clear photos taken in daylight, the price, the sizes or colours you have (as variants, so stock is tracked for each one), and a description that answers the questions customers usually ask on WhatsApp: fabric, size chart, care instructions and delivery time.' },
      { type: 'h2', text: '5. Set up delivery and cash on delivery' },
      { type: 'p', text: 'Delivery is where many new stores lose money, so set it up before you launch. Decide which cities or regions you deliver to and what each one costs. In Solvexo you create shipping zones and list the courier services you use, and checkout works out the shipping cost for each order automatically.' },
      { type: 'p', text: 'Most shoppers in Pakistan still prefer to pay cash on delivery, so offer it from day one. Solvexo checkout supports cash on delivery as well as card payments.' },
      { type: 'h2', text: '6. Prepare your store pages and policies' },
      { type: 'ul', items: [
        'An About page with your story and a photo of you or your shop builds trust.',
        'A clear return and exchange policy reduces doubts before the first order.',
        'Your WhatsApp number and email address, shown where customers can find them.',
      ] },
      { type: 'h2', text: '7. Get your first orders' },
      { type: 'p', text: 'Share your store link everywhere you already have customers: your Instagram bio, Facebook page, WhatsApp status and business card. Offer a small launch discount code to your existing followers. A coupon code or an automatic discount on a category is a simple way to give people a reason to order this week instead of "later".' },
      { type: 'h2', text: '8. Keep improving' },
      { type: 'p', text: 'After the first few weeks, look at which products sell, where your visitors come from and how many of them order. Add more of what works and fix what does not. Small steps every week add up to a store that grows.' },
      { type: 'p', text: 'Ready to start? You can create your Solvexo store and add your first products in an afternoon.' },
    ],
  },
  {
    slug: 'instagram-whatsapp-vs-your-own-online-store',
    title: 'Selling on Instagram and WhatsApp? Why Your Own Online Store Still Matters',
    seoTitle: 'Why Instagram Sellers Still Need an Online Store',
    description: 'Instagram and WhatsApp are great for finding customers, but an online store of your own saves time, builds trust and keeps your business in your hands.',
    published: '2026-11-09',
    category: 'Selling online',
    readMinutes: 6,
    image: 'cosmetics',
    related: ['store-builder', 'orders-customers', 'domains'],
    body: [
      { type: 'p', text: 'Many small businesses in Pakistan start on Instagram, Facebook and WhatsApp. It makes sense: your customers are already there, and posting is free. But as orders grow, selling only through messages starts to cost you time and sales. Here is why a store of your own works alongside social media, not instead of it.' },
      { type: 'h2', text: 'The hidden cost of "DM for price"' },
      { type: 'p', text: 'Every customer who has to message you for the price, sizes or delivery charges is a customer who might not wait for your reply. When you are busy, replies take hours, and many people simply buy from someone else. A store shows prices, stock and delivery costs at any time of day, so customers can order while they are interested.' },
      { type: 'h2', text: 'Orders in one place, not in a hundred chats' },
      { type: 'p', text: 'When orders arrive as messages, addresses get lost, quantities get mixed up and it is hard to see who has paid. In an online store every order is saved with the customer\'s details, items and address, and you can track it from new to delivered. You also build a customer list you can return to with new arrivals.' },
      { type: 'h2', text: 'Trust that converts' },
      { type: 'p', text: 'A proper store with clear policies, an About page and a checkout that works feels more trustworthy than a chat. That matters most for new customers who have never bought from you. With your own domain name, your business looks established from the very first visit.' },
      { type: 'h2', text: 'Your business, your rules' },
      { type: 'p', text: 'Social platforms change their rules and reach whenever they like, and accounts can be restricted. Your store and your customer list belong to you. Keep using Instagram and WhatsApp to find and talk to customers, and send them to your store to buy.' },
      { type: 'h2', text: 'How to combine them' },
      { type: 'ol', items: [
        'Put your store link in your Instagram and Facebook bio.',
        'In each post or story, link to the exact product page, not just your home page.',
        'Answer questions on WhatsApp, then send the product link so the customer orders in the store.',
        'Use a discount code for your followers to see which posts bring orders.',
      ] },
      { type: 'tip', text: 'Keep a few WhatsApp quick replies with links to your most popular products. It turns questions into orders in one tap.' },
      { type: 'p', text: 'With Solvexo you can have a store with your own branding, product pages, cash on delivery and order tracking, and keep selling on social media as you do today.' },
    ],
  },
  {
    slug: 'pos-for-clothing-shops',
    title: 'POS for Clothing Shops: Sell In-Store and Online From One Stock List',
    seoTitle: 'POS for Clothing Shops: In-Store & Online Sales',
    description: 'How clothing and fashion shops can use one point of sale and one stock list for the shop counter and the online store, so sizes never oversell.',
    published: '2026-11-09',
    category: 'In-store selling',
    readMinutes: 6,
    image: 'fashionRack',
    related: ['pos', 'inventory', 'store-builder'],
    body: [
      { type: 'p', text: 'If you run a clothing shop and also sell online, you know the problem: a customer orders a medium online, but the last medium was sold at the counter this morning. Now you have to call, apologise and refund. The fix is simple in principle: the shop and the website should use the same stock list.' },
      { type: 'h2', text: 'Why clothing is harder than other products' },
      { type: 'p', text: 'One design can come in five sizes and three colours, which means fifteen separate items to track. A paper register or a spreadsheet updated at night cannot keep up when you sell in two places at once. Stock has to be tracked for each size and colour, and it has to update the moment something sells.' },
      { type: 'h2', text: 'What a good POS should do for a clothing shop' },
      { type: 'ul', items: [
        'Find a product quickly by name and pick the exact size and colour.',
        'Reduce stock for that variant immediately, for both the shop and the online store.',
        'Let each staff member log in with their own PIN, so you know who sold what.',
        'Print or share a receipt for the customer.',
        'Keep the sale in the same order history as your online orders.',
      ] },
      { type: 'p', text: 'Solvexo POS works this way: it shares the exact same inventory and order records as your Solvexo online store, tracks stock per variant, and uses PIN-based staff logins with register sessions. You can also use it on its own if you only sell in person today.' },
      { type: 'h2', text: 'Setting it up' },
      { type: 'ol', items: [
        'Add each design once, with sizes and colours as variants.',
        'Count your current stock and enter it for every variant.',
        'Create PINs for your staff.',
        'Start selling at the counter. Every sale updates the online store\'s stock too.',
      ] },
      { type: 'tip', text: 'Do a quick stock count of your fastest-selling sizes once a week. It catches mistakes early and keeps online customers from ordering what you no longer have.' },
      { type: 'h2', text: 'One business, not two' },
      { type: 'p', text: 'When the counter and the website share stock, orders and customer history, you stop running two businesses side by side. You can see what really sells, reorder the right sizes, and offer online customers the same range your walk-in customers see.' },
    ],
  },
  {
    slug: 'cash-on-delivery-online-store-guide',
    title: 'Cash on Delivery for Online Stores: How to Reduce Returns and Fake Orders',
    seoTitle: 'Cash on Delivery: Cut Returns and Fake Orders',
    description: 'Cash on delivery helps you sell more in Pakistan, but returned parcels cost money. Practical steps to keep COD orders real and reduce returns.',
    published: '2026-11-09',
    category: 'Orders & delivery',
    readMinutes: 6,
    image: 'businessHandshake',
    related: ['checkout', 'shipping', 'orders-customers'],
    body: [
      { type: 'p', text: 'Cash on delivery (COD) is how many Pakistani shoppers prefer to pay for online orders. Offering it usually means more orders, especially from first-time customers. The downside is that some parcels come back: the customer changed their mind, was not home, or never meant to buy. Each returned parcel costs you delivery both ways. Here is how to keep COD working for you.' },
      { type: 'h2', text: 'Make the product page answer every question' },
      { type: 'p', text: 'Many returns happen because the item was not what the customer expected. Show real photos, the exact size chart, fabric details and the total price including delivery. The fewer surprises at the door, the fewer refusals.' },
      { type: 'h2', text: 'Confirm orders before you ship' },
      { type: 'p', text: 'A short call or WhatsApp message before dispatching a COD order catches wrong addresses and changed minds before you pay for delivery. Confirm the items, the total amount and when the customer will be available.' },
      { type: 'h2', text: 'Set clear delivery charges and areas' },
      { type: 'p', text: 'Charge delivery fairly for each area, and show it at checkout, not after. In Solvexo you set up shipping zones with their own rates and list the couriers you use, and checkout shows the right shipping cost automatically.' },
      { type: 'h2', text: 'Encourage advance payment, gently' },
      { type: 'ul', items: [
        'Offer a small discount for paying online in advance.',
        'For expensive or custom-made items, ask for an advance before you start.',
        'Keep COD available for regular customers who have paid before.',
      ] },
      { type: 'h2', text: 'Keep a record of every order' },
      { type: 'p', text: 'Track which orders were delivered, refused or returned, and why. Over time you will see patterns: certain areas, products or order sizes. Solvexo keeps every order with its status and customer history, so you can see repeat customers and spot problems early.' },
      { type: 'tip', text: 'Pack carefully and ship quickly. An order that arrives within a day or two is far less likely to be refused than one that takes a week.' },
      { type: 'p', text: 'COD is part of selling in Pakistan. With clear product pages, confirmed orders and fair delivery charges, it can bring you more customers without eating into your profit.' },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find(p => p.slug === slug);
}

/** Newest first. */
export const SORTED_BLOG_POSTS = [...BLOG_POSTS].sort((a, b) => b.published.localeCompare(a.published));
