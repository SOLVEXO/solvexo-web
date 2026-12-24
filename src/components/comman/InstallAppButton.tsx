import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

/**
 * "Install app" row for the seller dashboard. Chrome/Edge/Android: opens the browser's own install dialog.
 * iPhone Safari has no such dialog, so it gets a one-line "Share → Add to Home Screen" hint instead.
 * Renders nothing when the app is already installed or the browser cannot install it.
 */
export function InstallAppButton({ className }: { className?: string }) {
  const { canInstall, showIosHint, install } = useInstallPrompt();
  const [declined, setDeclined] = useState(false);

  if (showIosHint) {
    return (
      <p className={className ?? 'm-0 mb-3 flex items-start gap-2 rounded-xl border border-bone bg-white px-4 py-3 text-[13px] text-slate'}>
        <Share size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>To install this app on your iPhone, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</span>
      </p>
    );
  }
  if (!canInstall || declined) return null;

  return (
    <button type="button"
      onClick={async () => { if ((await install()) === 'dismissed') setDeclined(true); }}
      className={className ?? 'mb-3 flex w-full items-center gap-3 rounded-xl border border-bone bg-white px-4 py-3 text-left text-[14px] font-medium text-carbon cursor-pointer hover:bg-mist'}>
      <Download size={18} className="shrink-0 text-brand-orange" aria-hidden="true" />
      <span className="flex-1">Install the Solvexo app<span className="block text-[12px] font-normal text-slate">Open your store from your home screen, like an app.</span></span>
    </button>
  );
}
