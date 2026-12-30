import { Store, WifiOff } from 'lucide-react';
import './storeStatus.css';

/** No store could be shown, so there is no theme to borrow: a plain page with no platform branding. */
export function StoreMissingScreen({ unavailable, knownAddress }: { unavailable: boolean; knownAddress: boolean }) {
  const Icon = unavailable ? WifiOff : Store;
  return (
    <main className="sx-store-status sx-store-status--page">
      <Icon className="sx-store-status__icon" strokeWidth={1.3} aria-hidden="true" />
      <h1>{unavailable ? 'We can’t load this store right now' : knownAddress ? 'Store not found' : 'No store at this address yet'}</h1>
      <p>{unavailable ? 'Please try again in a moment.' : knownAddress ? 'Check the address and try again.' : 'This domain isn’t connected to a store.'}</p>
      {unavailable && <button type="button" onClick={() => window.location.reload()}>Try again</button>}
    </main>
  );
}
