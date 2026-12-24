import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SizeChartButton } from './SizeChart';
import { hasSizeChart } from './sizeChartUtil';
import type { SizeChart } from '@/api/services/product';

const tone = { bg: '#fff', ink: '#111', inkMuted: '#666', border: '#ddd' };
const chart: SizeChart = {
  title: 'Tops', unit: 'cm', columns: ['Chest', 'Waist'],
  rows: [{ label: 'S', values: ['90', '70'] }, { label: 'M', values: ['96', '76'] }],
  note: 'Body measurements',
};

afterEach(cleanup);

describe('hasSizeChart', () => {
  it('needs at least one column and one row', () => {
    expect(hasSizeChart(undefined)).toBe(false);
    expect(hasSizeChart(null)).toBe(false);
    expect(hasSizeChart({ title: 'x', columns: [], rows: [] })).toBe(false);
    expect(hasSizeChart({ title: 'x', columns: ['A'], rows: [] })).toBe(false);
    expect(hasSizeChart(chart)).toBe(true);
  });
});

describe('SizeChartButton', () => {
  it('renders nothing for a product without a chart', () => {
    const { container } = render(<SizeChartButton chart={null} tone={tone} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows the button and, once opened, the table with its note and unit', () => {
    render(<SizeChartButton chart={chart} tone={tone} />);
    fireEvent.click(screen.getByRole('button', { name: /size chart/i }));
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.hasAttribute('open')).toBe(true);
    // each value is announced with its column and row header
    expect(screen.getByRole('columnheader', { name: 'Chest' })).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'M' })).toBeTruthy();
    expect(screen.getByText('96')).toBeTruthy();
    expect(screen.getByText('Body measurements')).toBeTruthy();
    expect(screen.getByText(/centimetres/i)).toBeTruthy();
  });

  it('closes with the Close button', () => {
    render(<SizeChartButton chart={chart} tone={tone} />);
    fireEvent.click(screen.getByRole('button', { name: /size chart/i }));
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect((document.querySelector('dialog') as HTMLDialogElement).hasAttribute('open')).toBe(false);
  });
});
