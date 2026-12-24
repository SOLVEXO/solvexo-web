import type { SizeChart } from '@/api/services/product';

/** Same limits as the API (products/product-input.util.ts SIZE_CHART_LIMITS). */
export const SIZE_CHART_LIMITS = { title: 60, columns: 8, column: 30, rows: 30, label: 40, value: 30, note: 300 };

export const emptySizeChart = (): SizeChart => ({ title: 'Size chart', columns: ['Chest', 'Waist'], rows: [{ label: 'S', values: ['', ''] }] });

/** Starting points the seller edits. The numbers are common examples, not a promise about any brand's fit. */
export const SIZE_CHART_TEMPLATES: { id: string; label: string; build: () => SizeChart }[] = [
  {
    id: 'tops', label: 'Tops (cm)',
    build: () => ({
      title: 'Tops', unit: 'cm', columns: ['Chest', 'Waist', 'Length'],
      rows: [
        { label: 'S', values: ['90', '76', '68'] },
        { label: 'M', values: ['96', '82', '70'] },
        { label: 'L', values: ['102', '88', '72'] },
        { label: 'XL', values: ['108', '94', '74'] },
      ],
      note: 'Measurements are of the body.',
    }),
  },
  {
    id: 'bottoms', label: 'Bottoms (cm)',
    build: () => ({
      title: 'Bottoms', unit: 'cm', columns: ['Waist', 'Hip', 'Inseam'],
      rows: [
        { label: '30', values: ['76', '94', '78'] },
        { label: '32', values: ['81', '99', '79'] },
        { label: '34', values: ['86', '104', '80'] },
        { label: '36', values: ['91', '109', '81'] },
      ],
    }),
  },
  {
    id: 'shoes', label: 'Shoes (EU / UK / foot length)',
    build: () => ({
      title: 'Shoes', unit: 'mixed', columns: ['UK', 'US', 'Foot length (cm)'],
      rows: [
        { label: 'EU 40', values: ['6.5', '7.5', '25.0'] },
        { label: 'EU 41', values: ['7.5', '8.5', '25.7'] },
        { label: 'EU 42', values: ['8', '9', '26.3'] },
        { label: 'EU 43', values: ['9', '10', '27.0'] },
      ],
    }),
  },
];
