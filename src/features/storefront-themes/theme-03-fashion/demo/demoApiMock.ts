import { DEMO_PRODUCTS } from './fashionDemoData';

const IMG = '/theme-demo/maison';

// Mock collection data matching the API response shape
export const DEMO_COLLECTION = {
  _id: 'demo-collection',
  name: 'All products',
  slug: 'all',
  description: 'Browse the full collection.',
  image: `${IMG}/cat-apparel.jpg`,
  templateKey: 'default',
  defaultSort: 'manual',
  seo: { metaTitle: '', metaDescription: '' },
};

// Mock products matching PublicStoreProduct shape
export const DEMO_PUBLIC_PRODUCTS = DEMO_PRODUCTS.map((p: any) => ({
  _id: p._id,
  slug: p.slug,
  name: p.name,
  images: [p.image],
  defaultVariantPrice: parseFloat(p.price.replace('$', '')),
  compareAtPrice: p.comparePrice ? parseFloat(p.comparePrice.replace('$', '')) : null,
  inStock: !p.soldOut,
  tags: [p.tag],
  variants: p.variants.map((v: any) => ({ _id: v._id, options: [{ name: 'Size', value: v.name }], images: [p.image] })),
  averageRating: p.rating,
  categoryName: p.tag,
}));

// Mock product detail matching the API response shape
export function getDemoProductDetail(slug: string) {
  const p = DEMO_PRODUCTS.find((x: any) => x.slug === slug) ?? DEMO_PRODUCTS[0];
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
    },
variants: p.variants.map((v: any) => ({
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

// Mock sections for templates
export const DEMO_SECTIONS: any[] = [];