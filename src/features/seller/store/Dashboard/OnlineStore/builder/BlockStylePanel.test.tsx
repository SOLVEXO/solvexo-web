import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { BlockStylePanel } from './BlockStylePanel';

afterEach(cleanup);
const MORE = /More options/i;

describe('BlockStylePanel: rare controls stay behind "More options"', () => {
  it('a new block shows the basics only; the button reveals the rest', () => {
    render(<BlockStylePanel settings={{}} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^Style/ }));
    expect(screen.queryByText('Animation time (replaces Speed)')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: MORE }));
    expect(screen.getByText('Animation time (replaces Speed)')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Fewer options/i })).toBeTruthy();
  });

  it('a block that already uses a rare control opens them by itself', () => {
    render(<BlockStylePanel settings={{ style: { animationDelay: 300 } }} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^Style/ }));
    expect(screen.getByText('Delay before it starts')).toBeTruthy();
    expect(screen.queryByRole('button', { name: MORE })).toBeNull();
  });
});
