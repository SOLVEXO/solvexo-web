import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { resetInstallPromptForTests } from './useInstallPrompt';
import { InstallAppButton } from '@/components/comman/InstallAppButton';

function fireInstallEvent(outcome: 'accepted' | 'dismissed') {
  const ev = new Event('beforeinstallprompt', { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
  ev.prompt = vi.fn(async () => undefined);
  ev.userChoice = Promise.resolve({ outcome });
  act(() => { window.dispatchEvent(ev); });
  return ev;
}

afterEach(() => { cleanup(); act(() => resetInstallPromptForTests()); });

describe('InstallAppButton', () => {
  it('shows nothing until the browser offers to install', () => {
    const { container } = render(<InstallAppButton />);
    expect(container.innerHTML).toBe('');
  });

  it('appears when the browser fires beforeinstallprompt and opens the browser dialog on click', async () => {
    render(<InstallAppButton />);
    const ev = fireInstallEvent('accepted');
    expect(ev.defaultPrevented).toBe(true); // the browser's own mini bar is held back
    const btn = screen.getByRole('button', { name: /install the solvexo app/i });
    await act(async () => { fireEvent.click(btn); });
    expect(ev.prompt).toHaveBeenCalledTimes(1);
    // a prompt can only be used once: the row goes away afterwards
    expect(screen.queryByRole('button', { name: /install the solvexo app/i })).toBeNull();
  });

  it('hides the row when the person dismisses the dialog', async () => {
    render(<InstallAppButton />);
    fireInstallEvent('dismissed');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /install the solvexo app/i })); });
    expect(screen.queryByRole('button', { name: /install the solvexo app/i })).toBeNull();
  });

  it('goes away once the app is installed', () => {
    render(<InstallAppButton />);
    fireInstallEvent('accepted');
    expect(screen.queryByRole('button', { name: /install the solvexo app/i })).not.toBeNull();
    act(() => { window.dispatchEvent(new Event('appinstalled')); });
    expect(screen.queryByRole('button', { name: /install the solvexo app/i })).toBeNull();
  });
});
