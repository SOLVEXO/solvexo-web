import axios from 'axios';
import { DEMO_PRODUCTS } from './fashionDemoData';

const IMG = '/theme-demo/maison';

// Mock product detail matching the API response shape
function getDemoProductDetail(slug: string) {
  const p = DEMO_PRODUCTS.find(x => x.slug === slug) ?? DEMO_PRODUCTS[0];
  return {
    product: {
      _id: p._id,
      slug: p.slug,
      name: p.name,
      description: 'A considered piece in honest fabrics, made to be worn on repeat. Available in multiple sizes.',
      images: [p.image, p.second].filter(Boolean),
      type: 'physical',
      productType: 'physical',
      tags: [p.tag],
      templateKey: 'default',
      averageRating: p.rating,
      reviewCount: 12,
      variants: p.variants.map(v => ({
        _id: v._id,
        name: v.name,
        price: v.price,
        options: [{ name: 'Size', value: v.name }],
        stock: p.soldOut ? 0 : 10,
        images: [p.image],
        sku: `SKU-${v._id}`,
      })),
    },
    variants: p.variants.map(v => ({
      _id: v._id,
      name: v.name,
      price: v.price,
      options: [{ name: 'Size', value: v.name }],
      stock: p.soldOut ? 0 : 10,
      images: [p.image],
      sku: `SKU-${v._id}`,
    })),
    defaultVariant: p.variants[0]._id,
  };
}

const DEMO_COLLECTION_DATA = {
  _id: 'demo-collection',
  name: 'All products',
  slug: 'all',
  description: 'Browse the full collection.',
  image: `${IMG}/cat-apparel.jpg`,
  templateKey: 'default',
  defaultSort: 'manual',
  seo: { metaTitle: '', metaDescription: '' },
};

const DEMO_PUBLIC_PRODUCTS = DEMO_PRODUCTS.map(p => ({
  _id: p._id,
  slug: p.slug,
  name: p.name,
  images: [p.image],
  defaultVariantPrice: parseFloat(p.price.replace('$', '')),
  compareAtPrice: p.comparePrice ? parseFloat(p.comparePrice.replace('$', '')) : null,
  inStock: !p.soldOut,
  tags: [p.tag],
  variants: p.variants.map(v => ({ _id: v._id, options: [{ name: 'Size', value: v.name }], images: [p.image] })),
  averageRating: p.rating,
  categoryName: p.tag,
}));

// Install mock interceptor for demo store
export function installDemoMock() {
  axios.interceptors.request.use((config) => {
    const url = config.url || '';

    // Intercept collection by slug
    if (url.includes('/collections/') && url.includes('demo')) {
      return Promise.resolve({
        ...config,
        adapter: () => Promise.resolve({
          data: { data: DEMO_COLLECTION_DATA },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }),
      } as any);
    }

    // Intercept product by slug/id
    if (url.includes('/products/') && url.includes('demo')) {
      const slug = url.split('/').pop() || DEMO_PUBLIC_PRODUCTS[0].slug;
      return Promise.resolve({
        ...config,
        adapter: () => Promise.resolve({
          data: { data: getDemoProductDetail(slug) },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }),
      } as any);
    }

    // Intercept collection template
    if (url.includes('/collection-template/') && url.includes('demo')) {
      return Promise.resolve({
        ...config,
        adapter: () => Promise.resolve({
          data: { data: { sections: [] } },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }),
      } as any);
    }

    // Intercept public store products list
    if (url.includes('/store/public/demo/products') || url.includes('/products/public/demo')) {
      return Promise.resolve({
        ...config,
        adapter: () => Promise.resolve({
          data: { data: { products: DEMO_PUBLIC_PRODUCTS, pagination: { page: 1, limit: 20, total: DEMO_PUBLIC_PRODUCTS.length, totalPages: 1 } } },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }),
      } as any);
    }

    // Intercept store public data
    if (url.includes('/store/public/demo') || url.includes('/store/public?slug=demo')) {
      return Promise.resolve({
        ...config,
        adapter: () => Promise.resolve({
          data: { data: { storeId: 'demo', name: 'Maison', slug: 'demo', baseCurrency: 'USD', logo: null, description: 'A clean storefront', tagline: 'Modern style', privacyMode: 'public', cookieBannerEnabled: false } },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }),
      } as any);
    }

    return config;
  });
}

export function uninstallDemoMock() {
  axios.interceptors.request.clear();
}