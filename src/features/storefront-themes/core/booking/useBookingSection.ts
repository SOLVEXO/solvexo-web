import { useEffect, useState } from 'react';
import { apiPublicBookableServices, type PublicBookableService } from '@/api/services/bookings';
import { useStorefront } from '@/features/storefront/StorefrontContext';

export interface BookingSectionSettings {
  heading?: string; intro?: string; layout?: 'grid' | 'list' | 'banner' | 'quick'; serviceIds?: string[]; limit?: number;
  buttonLabel?: string; showPrice?: boolean; showDuration?: boolean;
}

/** The services a "Book an appointment" section shows, plus the address of the booking page. No design: every theme draws its own. */
export function useBookingSection(settings: BookingSectionSettings) {
  const { store } = useStorefront();
  const [services, setServices] = useState<PublicBookableService[] | null>(null);
  useEffect(() => {
    let off = false;
    apiPublicBookableServices(store.storeId).then((r) => { if (!off) setServices(r); }).catch(() => { if (!off) setServices([]); });
    return () => { off = true; };
  }, [store.storeId]);
  const chosen = Array.isArray(settings.serviceIds) ? settings.serviceIds : [];
  const limit = Math.min(12, Math.max(1, Number(settings.limit) || 6));
  const all = services ?? [];
  const picked = chosen.length ? chosen.map((id) => all.find((s) => s._id === id)).filter((s): s is PublicBookableService => !!s) : all;
  const items = picked.slice(0, limit);
  const layout = settings.layout ?? 'grid';
  return {
    loading: services === null,
    items,
    layout,
    heading: settings.heading ?? 'Book an appointment',
    intro: settings.intro ?? '',
    buttonLabel: settings.buttonLabel || 'Book now',
    showPrice: settings.showPrice !== false,
    showDuration: settings.showDuration !== false,
    hrefFor: (serviceId?: string) => (serviceId ? `/book?service=${encodeURIComponent(serviceId)}` : '/book'),
  };
}
