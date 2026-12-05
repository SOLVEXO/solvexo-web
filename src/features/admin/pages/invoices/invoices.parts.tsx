import type { ReactNode } from 'react';
import { FileText } from 'lucide-react';
import { Badge, Button, EmptyState } from '@/components/comman/ui';
import type { BadgeColor } from '@/types';
import { INVOICE_STATUS_LABELS, type InvoiceStatus } from '@/api/services/customInvoices';

export const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <EmptyState icon={<FileText size={28} className="text-slate/50" />} title="Could not load this" description="Check your connection and try again." action={{ label: 'Try again', onClick: onRetry }} />
);
export const Heading = ({ children, className = '' }: { children: ReactNode; className?: string }) => <p className={`text-[13px] font-semibold text-charcoal ${className}`}>{children}</p>;

export const Footer = ({ onClose, busy, label, onSave, disabled }: { onClose: () => void; busy: boolean; label: string; onSave: () => void; disabled?: boolean }) => (
  <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={disabled} onClick={onSave}>{label}</Button></div>
);

const STATUS_COLOR: Record<InvoiceStatus, BadgeColor> = { draft: 'gray', open: 'blue', paid: 'green', void: 'gray', uncollectible: 'red' };
/** Draft / Unpaid / Paid…; an open invoice past its due date reads Overdue; a receipt waiting reads To confirm. */
export function InvoiceStatusBadge({ status, overdue, toConfirm }: { status: InvoiceStatus; overdue?: boolean; toConfirm?: boolean }) {
  if (toConfirm) return <Badge size="sm" color="yellow">To confirm</Badge>;
  if (overdue && status === 'open') return <Badge size="sm" color="red">Overdue</Badge>;
  return <Badge size="sm" color={STATUS_COLOR[status]}>{INVOICE_STATUS_LABELS[status]}</Badge>;
}

