import { useState, type CSSProperties } from 'react';
import {
  ArrowRight, Ban, Clock, Link2Off, RefreshCw, SearchX, ShieldOff, Sparkles, TriangleAlert, UserRound, WifiOff, Wrench,
  type LucideIcon,
} from 'lucide-react';
import { SolvexoLogo } from '@/components/comman/ui/SolvexoLogo';
import { apiLogout, TokenStorage } from '@/api/services/auth';
import { statusLinks, type StatusLink } from './statusLinks';
import './statusScreen.css';

export type StatusKind =
  | 'notFound' | 'crash' | 'noAccess' | 'plan' | 'offline' | 'server' | 'maintenance' | 'session' | 'expiredLink' | 'suspended' | 'updating';

interface Preset { label: string; title: string; message: string; icon: LucideIcon; waiting?: string }

/** Words and picture for each situation. Nothing technical is ever shown to the person looking at it. */
const PRESETS: Record<StatusKind, Preset> = {
  notFound: { label: 'Page not found', title: 'We can’t find that page', message: 'The link may be old or mistyped. Pick a place below and carry on.', icon: SearchX },
  crash: { label: 'Something went wrong', title: 'This page didn’t load properly', message: 'Please try again. If it keeps happening, our support team can help.', icon: TriangleAlert },
  noAccess: { label: 'Restricted', title: 'You don’t have access to this page', message: 'Ask the store owner to add it to your role.', icon: ShieldOff },
  plan: { label: 'Higher plan', title: 'Unlock this feature', message: 'It comes with a higher plan. You will see the price before anything changes.', icon: Sparkles },
  offline: { label: 'No connection', title: 'You’re offline', message: 'Check your internet connection. You can carry on as soon as you are back.', icon: WifiOff, waiting: 'Waiting for your connection' },
  server: { label: 'Temporary problem', title: 'We’re taking longer than usual', message: 'Please try again in a moment.', icon: Clock },
  maintenance: { label: 'Scheduled update', title: 'We’ll be right back', message: 'We’re improving Solvexo. This usually takes a few minutes.', icon: Wrench, waiting: 'Update in progress' },
  session: { label: 'Signed out', title: 'Sign in to continue', message: 'Your session ended. Sign in and carry on where you left off.', icon: UserRound },
  expiredLink: { label: 'Link not available', title: 'This link no longer works', message: 'It may have expired or already been used. Ask for a new one.', icon: Link2Off },
  suspended: { label: 'Account on hold', title: 'Your account is suspended', message: 'Contact our support team and we will help you get back in.', icon: Ban },
  updating: { label: 'Updating', title: 'Updating, one moment…', message: 'A newer version of Solvexo is loading.', icon: RefreshCw },
};

export interface StatusAction { label: string; onClick: () => void }

export interface StatusScreenProps {
  kind: StatusKind;
  /** `full` covers the window (nothing else can be done here); `inline` fills the content area and keeps the sidebar. */
  variant?: 'full' | 'inline';
  label?: string;
  title?: string;
  message?: string;
  primary?: StatusAction;
  secondary?: StatusAction;
  /** Icon shortcuts. Default: the usual places for this address; pass [] for none. */
  links?: StatusLink[];
}

async function signOut() {
  try { await apiLogout(); } catch { /* the local session is cleared either way */ }
  TokenStorage.clear();
  window.location.assign('/login');
}

export function StatusScreen({ kind, variant = 'full', label, title, message, primary, secondary, links }: StatusScreenProps) {
  const preset = PRESETS[kind];
  const Icon = preset.icon;
  const heading = title ?? preset.title;
  const [signedIn] = useState(() => TokenStorage.isLoggedIn());
  const shortcuts = links ?? (kind === 'updating' ? [] : statusLinks(window.location.pathname));
  const full = variant === 'full';

  const body = (
    <div className="sx-status__center">
      <div className="sx-status__split">
        <div className="sx-status__copy">
          <p className="sx-status__label">{label ?? preset.label}</p>
          <h1 className="sx-status__title" aria-label={heading}>
            {heading.split(' ').map((word, i) => (
              <span key={`${word}-${i}`} aria-hidden="true">
                <span className="sx-status__word"><span style={{ '--n': i } as CSSProperties}>{word}</span></span>{' '}
              </span>
            ))}
          </h1>
          <p className="sx-status__text">{message ?? preset.message}</p>
          {(primary || secondary) && (
            <div className="sx-status__actions">
              {primary && (
                <button type="button" className="sx-status__btn sx-status__btn--primary" onClick={primary.onClick}>
                  {primary.label}<ArrowRight size={17} aria-hidden="true" />
                </button>
              )}
              {secondary && <button type="button" className="sx-status__btn" onClick={secondary.onClick}>{secondary.label}</button>}
            </div>
          )}
          {preset.waiting && <p className="sx-status__wait"><i aria-hidden="true" />{preset.waiting}</p>}
          {shortcuts.length > 0 && (
            <nav className="sx-status__links" aria-label="Shortcuts">
              {shortcuts.map(({ label: name, path, icon: LinkIcon }) => (
                <button key={path} type="button" className="sx-status__link" onClick={() => window.location.assign(path)}>
                  <span><LinkIcon size={19} aria-hidden="true" /></span>{name}
                </button>
              ))}
            </nav>
          )}
        </div>
        <div className="sx-status__art" aria-hidden="true">
          <i className="sx-status__ring sx-status__ring--far" /><i className="sx-status__ring" /><i className="sx-status__disc" /><i className="sx-status__arc" />
          <b className="sx-status__core"><Icon strokeWidth={1.7} /></b>
          {(['a', 'b', 'c'] as const).map((k, i) => {
            const Sat = [LayoutSat, BagSat, HelpSat][i];
            return <i key={k} className={`sx-status__sat sx-status__sat--${k}`}><Sat /></i>;
          })}
        </div>
      </div>
    </div>
  );

  if (!full) return <section role="alert" className="sx-status sx-status--inline">{body}</section>;

  return (
    <div role="alert" className="sx-status sx-status--full">
      <div className="sx-status__top">
        <SolvexoLogo size={32} variant="light" />
        {signedIn && kind !== 'updating' && kind !== 'session' && (
          <button type="button" className="sx-status__logout" onClick={() => void signOut()}>Log out</button>
        )}
      </div>
      <div className="sx-status__sheet">{body}</div>
    </div>
  );
}

// Small decorative pictures circling the main icon.
const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
function LayoutSat() { return <svg {...svg}><path d="M6 8h12l1 12H5z" /><path d="M9 8V6a3 3 0 016 0v2" /></svg>; }
function BagSat() { return <svg {...svg}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></svg>; }
function HelpSat() { return <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.3M12 17v.1" /></svg>; }
