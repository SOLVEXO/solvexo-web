import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RedirectsTable, lastHitLabel } from './RedirectsTable';

const row = { _id: 'r1', source: '/old', destination: '/new', statusCode: 301, isActive: true, hitCount: 3, lastHitAt: '2026-12-01T10:00:00.000Z' };

afterEach(cleanup);

describe('RedirectsTable', () => {
  it('asks before deleting and only deletes after the confirm button', async () => {
    const onDelete = vi.fn();
    render(<RedirectsTable data={[row]} onEdit={() => {}} onDelete={onDelete} onToggleActive={() => {}} />);
    fireEvent.click(screen.getAllByLabelText('Delete redirect')[0]);
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('Delete this redirect?')).toBeTruthy();
    expect(screen.getByText(/used 3 times/)).toBeTruthy();
    fireEvent.click(screen.getByText('Yes, delete'));
    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
    expect(onDelete.mock.calls[0][0]._id).toBe('r1');
  });
  it('Keep it closes the dialog without deleting', () => {
    const onDelete = vi.fn();
    render(<RedirectsTable data={[row]} onEdit={() => {}} onDelete={onDelete} onToggleActive={() => {}} />);
    fireEvent.click(screen.getAllByLabelText('Delete redirect')[0]);
    fireEvent.click(screen.getByText('Keep it'));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete this redirect?')).toBeNull();
  });
  it('shows Never for a rule nobody used', () => {
    expect(lastHitLabel(null)).toBe('Never');
    expect(lastHitLabel('garbage')).toBe('Never');
  });
});
