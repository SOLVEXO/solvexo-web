import { TicketsView, type TicketsKit } from '../../core/product/TicketsView';
import { Page, PageTitle, Card, Notice, EmptyState, ErrorState, SkeletonBlock, StatusPill, PillButton } from '../ui/gravityForm';

const kit: TicketsKit = { Page, PageTitle, Card, Notice, EmptyState, ErrorState, SkeletonBlock, StatusPill, PillButton };

/** "My tickets" in this theme's own look (shared logic lives in core/product/TicketsView). */
export function GravityTicketsPage() {
  return <TicketsView kit={kit} />;
}
