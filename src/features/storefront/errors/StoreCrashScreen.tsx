import { useEffect } from 'react';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '../StorefrontContext';
import './storeStatus.css';

/** A store page that broke, drawn with the store's own colours, font and button shape. Header and footer stay. */
export function StoreCrashScreen({ onRetry }: { onRetry: () => void }) {
  const { cfg } = useStorefront();

  // A page that failed because the connection dropped comes back by itself.
  useEffect(() => {
    window.addEventListener('online', onRetry);
    return () => window.removeEventListener('online', onRetry);
  }, [onRetry]);

  return (
    <section role="alert" className="sx-store-status" style={{ background: cfg.bgColor, color: cfg.textColor, fontFamily: cfg.font }}>
      <svg className="sx-store-status__icon" viewBox="0 0 24 24" fill="none" stroke={cfg.primaryColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17v.1" />
      </svg>
      <h1>{ts('common.somethingWrong', 'Something went wrong.')}</h1>
      <button type="button" onClick={() => window.location.reload()}
        style={{ background: cfg.primaryColor, borderColor: cfg.primaryColor, color: cfg.bgColor, borderRadius: cfg.buttonRadiusPx }}>
        {ts('checkout.tryAgain', 'Try again')}
      </button>
    </section>
  );
}
