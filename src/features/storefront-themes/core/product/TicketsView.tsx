import { type ButtonHTMLAttributes, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { activeLocale } from '../locale';
import { useMyTickets } from './useMyTickets';

/** The few building blocks of a theme's own page kit. Every theme already exports these with the same names. */
export interface TicketsKit {
  Page: ComponentType<{ children: ReactNode; narrow?: boolean }>;
  PageTitle: ComponentType<{ children: ReactNode; subtitle?: ReactNode }>;
  Card: ComponentType<{ children: ReactNode; tone?: 'line' | 'soft'; className?: string }>;
  Notice: ComponentType<{ tone?: 'info' | 'success' | 'error'; children: ReactNode }>;
  EmptyState: ComponentType<{ title: string; text?: string; action?: ReactNode }>;
  ErrorState: ComponentType<{ message: string; onRetry?: () => void }>;
  SkeletonBlock: ComponentType<{ h?: number; rows?: number }>;
  StatusPill: ComponentType<{ tone?: 'neutral' | 'good' | 'warn' | 'bad'; children: ReactNode }>;
  PillButton: ComponentType<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost'; loading?: boolean }>;
}

const when = (d: string | null) => (d ? new Date(d).toLocaleString(activeLocale(), { dateStyle: 'full', timeStyle: 'short' }) : null);

/** "My tickets" page drawn with a theme's own kit: one card per ticket with a QR code the door staff scan. */
export function TicketsView({ kit }: { kit: TicketsKit }) {
  const { Page, PageTitle, Card, Notice, EmptyState, ErrorState, SkeletonBlock, StatusPill, PillButton } = kit;
  const { signedIn, rows, qr, error, loadFailed, retry, downloading, downloadPdf } = useMyTickets();

  return (
    <Page narrow>
      <meta name="robots" content="noindex" />
      <PageTitle>{ts('pg.my_tickets', 'My tickets')}</PageTitle>

      {!signedIn ? (
        <EmptyState title={ts('pg.tickets_sign_in_title', 'Sign in to see your tickets')} action={<Link to="/login" className="underline">{ts('auth.signIn', 'Sign in')}</Link>} />
      ) : rows === null ? (
        <div role="status" aria-label={ts('pg.loading', 'Loading')}><SkeletonBlock h={140} rows={2} /></div>
      ) : loadFailed ? (
        <ErrorState message={error ?? ts('pg.tickets_load_failed', 'Could not load your tickets')} onRetry={retry} />
      ) : (
        <>
          {error && <div className="mb-4"><Notice tone="error">{error}</Notice></div>}
          {rows.length === 0 ? (
            <EmptyState title={ts('pg.tickets_none_yet', 'You have no tickets yet.')} />
          ) : (
            <>
              {rows.some((r) => r.status !== 'void') && (
                <div className="mb-4">
                  <PillButton variant="outline" onClick={() => void downloadPdf()} disabled={downloading !== null} loading={downloading === 'all'}>
                    {downloading === 'all' ? ts('pg.tickets_preparing_pdf', 'Preparing PDF…') : ts('pg.tickets_download_all', 'Download all as PDF')}
                  </PillButton>
                </div>
              )}
              <ul className="m-0 flex list-none flex-col gap-4 p-0">
                {rows.map((r) => (
                  <li key={r.id}>
                    <Card>
                      <div className="flex flex-col items-center gap-4 sm:flex-row">
                        <div className="w-full min-w-0 flex-1">
                          <p className="m-0 text-base font-semibold">{r.productName}</p>
                          {when(r.startsAt) && <p className="m-0 mt-1 text-sm opacity-80"><bdi>{when(r.startsAt)}</bdi></p>}
                          {r.venue && <p className="m-0 text-sm opacity-80">{r.venue}</p>}
                          {r.seat && <p className="m-0 text-sm font-medium">{r.seat}</p>}
                          <p className="m-0 mt-2 text-sm opacity-70">{r.holder ? `${r.holder} · ` : ''}{ts('pg.tickets_ticket_n', 'Ticket {{n}}', { n: r.seq })}</p>
                          <code dir="ltr" className="mt-1 block select-all font-mono text-sm">{r.code}</code>
                          <div className="mt-2">
                            <StatusPill tone={r.status === 'issued' ? 'good' : r.status === 'used' ? 'warn' : 'bad'}>
                              {r.status === 'issued' ? ts('pg.tickets_valid', 'Valid') : r.status === 'used' ? ts('pg.tickets_used', 'Already used') : ts('pg.tickets_cancelled', 'Cancelled (refunded)')}
                            </StatusPill>
                          </div>
                          {r.status === 'issued' && (
                            <div className="mt-3">
                              <PillButton variant="ghost" onClick={() => void downloadPdf(r.id)} disabled={downloading !== null} loading={downloading === r.id}>
                                {downloading === r.id ? ts('pg.tickets_preparing_pdf', 'Preparing PDF…') : ts('pg.tickets_download_pdf', 'Download PDF')}
                              </PillButton>
                            </div>
                          )}
                        </div>
                        {r.status === 'issued' && qr[r.id] && (
                          <img src={qr[r.id]} width={160} height={160} alt={ts('pg.tickets_qr_alt', 'QR code for ticket {{code}}', { code: r.code })} className="rounded bg-white p-1" />
                        )}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </Page>
  );
}
