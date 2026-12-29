import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { isChunkLoadError, isRecovering, recoverFromChunkError } from '@/utils/chunkRecovery';
import { getStoreSlugFromHost, isCustomDomainCandidate } from '@/utils/storefrontUrl';
import { StatusScreen } from './status/StatusScreen';
import { CardError } from './status/CardError';
import { homePath } from './status/statusLinks';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** When this value changes WHILE an error is being shown, the boundary
   *  clears its own error state so navigating away from a broken page
   *  recovers it — without needing a `key` prop that would force React to
   *  unmount/remount this boundary's entire subtree (and everything
   *  persistent inside it, e.g. a dashboard's sidebar layout) on every
   *  single navigation, error or not. No effect while there's no error. */
  resetKey?: unknown;
  /** Set for a boundary around ONE section of a page (a card, a settings tab): the fallback is a compact row naming that
   *  section with a retry, so the rest of the page keeps working instead of the whole screen going blank. */
  section?: string;
  /** Classes for the section fallback card; defaults to the page-section margin. */
  sectionClassName?: string;
  /** Set for a boundary around the page area of a dashboard: the screen fills that area and the sidebar stays usable. */
  inline?: boolean;
  /** A caller's own screen (the storefront draws one in the store's colours). Wins over the screens here. */
  fallback?: (retry: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/** What a broken page shows on the platform. Offline gets its own screen and comes back by itself. */
function CrashScreen({ variant, onRetry }: { variant: 'full' | 'inline'; onRetry: () => void }) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;

  useEffect(() => {
    if (!offline) return;
    window.addEventListener('online', onRetry);
    return () => window.removeEventListener('online', onRetry);
  }, [offline, onRetry]);

  const home = homePath(window.location.pathname);
  return (
    <StatusScreen
      kind={offline ? 'offline' : 'crash'}
      variant={variant}
      primary={{ label: 'Try again', onClick: () => window.location.reload() }}
      secondary={{ label: home.label, onClick: () => window.location.assign(home.path) }}
    />
  );
}

// Catches render-time errors and failed lazy-chunk loads anywhere below it so a
// single broken page can't take down the whole app with a blank white screen.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // After a deploy a device can ask for JS files that no longer exist, or hold a broken copy of one.
    // Repair and reload once automatically (guarded, so a real outage cannot loop).
    if (isRecovering() || (isChunkLoadError(error) && recoverFromChunkError(error))) {
      this.forceUpdate();
      return;
    }
    console.error(`[ErrorBoundary]${this.props.section ? ` ${this.props.section}:` : ''} Uncaught error:`, error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  handleReset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;

    if (this.props.fallback && !isRecovering()) return this.props.fallback(this.handleReset);

    // A merchant's own store never shows Solvexo's branded screens to its shoppers.
    const onStore = !!(getStoreSlugFromHost() || isCustomDomainCandidate());

    if (isRecovering()) {
      if (onStore || this.props.section) {
        return <p role="status" className="min-h-[55vh] flex items-center justify-center text-[13px] text-slate">Updating, one moment…</p>;
      }
      return <StatusScreen kind="updating" variant={this.props.inline ? 'inline' : 'full'} />;
    }

    if (this.props.section) {
      return <CardError what={this.props.section} onRetry={this.handleReset} className={this.props.sectionClassName ?? 'm-4 sm:m-7'} />;
    }

    if (onStore) {
      return (
        <div role="alert" className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-[17px] font-bold text-carbon">Something went wrong</h1>
          <p className="text-[13px] text-slate max-w-[360px]">This page didn’t load properly. Please try again.</p>
          <button type="button" onClick={() => window.location.reload()}
            className="h-10 px-5 rounded-lg border border-bone bg-white text-[13px] font-semibold text-carbon cursor-pointer">
            Try again
          </button>
        </div>
      );
    }

    return <CrashScreen variant={this.props.inline ? 'inline' : 'full'} onRetry={this.handleReset} />;
  }
}
