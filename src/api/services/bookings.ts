import client from '../client';

export type LocationType = 'in_person' | 'virtual' | 'customer_address';
export type PaymentMode = 'online' | 'pay_later';
export type ServiceStatus = 'active' | 'inactive' | 'draft';

export interface InPersonAddress { addressLine1: string; city: string; phone: string }

export interface BookableService {
  _id: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  currency: string;
  capacityPerSlot: number;
  cancellationWindowHours: number;
  locationTypes: LocationType[];
  inPersonAddress: InPersonAddress | null;
  paymentMode: PaymentMode;
  reminderHours?: number;
  status: ServiceStatus;
  hasAvailability?: boolean;
}

export interface ServiceInput {
  name: string;
  description?: string;
  durationMinutes: number;
  price: number;
  currency?: string;
  capacityPerSlot?: number;
  cancellationWindowHours?: number;
  locationTypes: LocationType[];
  inPersonAddress?: InPersonAddress;
  paymentMode?: PaymentMode;
  reminderHours?: number;
  status?: ServiceStatus;
}

export interface WeeklyRule { dayOfWeek: number; startTime: string; endTime: string }

export interface BookingRow {
  _id: string;
  serviceId?: string;
  serviceName: string;
  buyer: { name?: string; email?: string };
  date: string;
  startTime: string;
  endTime: string;
  locationType: LocationType;
  meetingLink: string | null;
  price: number;
  currency: string;
  paymentProvider: string | null;
  status: string;
  buyerNote: string | null;
}

interface Wrapped<T> { success: boolean; data: T }
const base = (storeId: string) => `/api/bookings/${storeId}`;

// ── Seller: services ─────────────────────────────────────────────────────────
export const apiListBookableServices = (storeId: string) =>
  (client.get(`${base(storeId)}/services`) as Promise<Wrapped<BookableService[]>>).then((r) => r.data);
export const apiCreateBookableService = (storeId: string, body: ServiceInput) =>
  client.post(`${base(storeId)}/services`, body) as Promise<Wrapped<BookableService>>;
export const apiUpdateBookableService = (storeId: string, serviceId: string, body: Partial<ServiceInput>) =>
  client.patch(`${base(storeId)}/services/${serviceId}`, body) as Promise<Wrapped<BookableService>>;
export const apiArchiveBookableService = (storeId: string, serviceId: string) =>
  client.delete(`${base(storeId)}/services/${serviceId}`) as Promise<unknown>;
export const apiGetServiceAvailability = (storeId: string, serviceId: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/availability`) as Promise<Wrapped<{ weeklyRules: WeeklyRule[] }>>).then((r) => r.data.weeklyRules ?? []);
export const apiSetServiceAvailability = (storeId: string, serviceId: string, weeklyRules: WeeklyRule[]) =>
  client.put(`${base(storeId)}/services/${serviceId}/availability`, { weeklyRules }) as Promise<unknown>;

// ── Seller: bookings ─────────────────────────────────────────────────────────
export const apiListSellerBookings = (storeId: string, params: { status?: string; page?: number; limit?: number }) =>
  (client.get(`${base(storeId)}/bookings`, { params }) as Promise<Wrapped<{ pagination: { page: number; limit: number; total: number; pages: number }; bookings: BookingRow[] }>>).then((r) => r.data);
export const apiConfirmBooking = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/confirm`, {}) as Promise<unknown>;
export const apiCompleteBooking = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/complete`, {}) as Promise<unknown>;
export const apiCancelSellerBooking = (storeId: string, id: string, reason?: string) =>
  client.patch(`${base(storeId)}/bookings/${id}/cancel`, { reason }) as Promise<unknown>;
export const apiSetBookingMeetingLink = (storeId: string, id: string, meetingLink: string) =>
  client.patch(`${base(storeId)}/bookings/${id}/meeting-link`, { meetingLink }) as Promise<unknown>;

// ── Buyer (storefront) ───────────────────────────────────────────────────────
export interface PublicBookableService extends BookableService { images?: string[] }

export const apiPublicBookableServices = (storeId: string) =>
  (client.get(`/api/bookings/public/${storeId}/services`) as Promise<Wrapped<PublicBookableService[]>>).then((r) => r.data);
export const apiPublicServiceSlots = (storeId: string, serviceId: string, date: string) =>
  (client.get(`/api/bookings/public/${storeId}/services/${serviceId}/slots`, { params: { date } }) as Promise<Wrapped<{ startTime: string; endTime: string }[] | { slots: { startTime: string; endTime: string }[] }>>).then((r) => (Array.isArray(r.data) ? r.data : r.data?.slots ?? []));
export const apiBookAppointment = (
  storeId: string,
  body: { serviceId: string; date: string; startTime: string; locationType?: LocationType; serviceAddress?: InPersonAddress; buyerNote?: string; packagePurchaseId?: string },
) => client.post('/api/bookings/book', { ...body, storeId }) as Promise<Wrapped<{ booking: { _id: string; status: string } }>>;
export interface MyBooking extends Omit<BookingRow, 'serviceName' | 'buyer'> { service?: { name: string } | null }
export const apiMyBookings = (storeId: string) =>
  (client.get('/api/bookings/my', { params: { storeId } }) as Promise<Wrapped<{ bookings: MyBooking[] }> | Wrapped<MyBooking[]>>).then((r) => {
    const d = (r as Wrapped<unknown>).data as { bookings?: MyBooking[] } | MyBooking[];
    return Array.isArray(d) ? d : d?.bookings ?? [];
  });
export const apiCancelMyBooking = (storeId: string, id: string, reason?: string) =>
  client.patch(`/api/bookings/my/${id}/cancel`, { reason, storeId }) as Promise<unknown>;

// ── Closed days, packages, rescheduling, guests ──────────────────────────────

export interface AvailabilityException { date: string; type: 'closed' | 'custom'; customStart?: string | null; customEnd?: string | null }
export interface ServiceAvailabilityData { weeklyRules: WeeklyRule[]; exceptions: AvailabilityException[] }
export interface AvailabilityConflict { date: string; count: number }

export const apiGetServiceAvailabilityFull = (storeId: string, serviceId: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/availability`) as Promise<Wrapped<{ weeklyRules?: WeeklyRule[]; exceptions?: AvailabilityException[] }>>).then((r) => ({
    weeklyRules: r.data.weeklyRules ?? [],
    exceptions: (r.data.exceptions ?? []).map((e) => ({ ...e, date: String(e.date).slice(0, 10) })),
  }) as ServiceAvailabilityData);

/** Saves weekly hours AND closed days together (the server replaces both). Returns days that still have appointments. */
export const apiSaveServiceAvailability = (storeId: string, serviceId: string, data: ServiceAvailabilityData) =>
  (client.put(`${base(storeId)}/services/${serviceId}/availability`, {
    weeklyRules: data.weeklyRules,
    exceptions: data.exceptions.map((e) => ({
      date: e.date, type: e.type,
      ...(e.type === 'custom' ? { customStart: e.customStart ?? undefined, customEnd: e.customEnd ?? undefined } : {}),
    })),
  }) as Promise<{ conflicts?: AvailabilityConflict[] }>).then((r) => r.conflicts ?? []);

export interface ServicePackage { _id: string; name: string; sessionsCount: number; price: number; currency: string; validityDays: number; status: 'active' | 'archived' }
export interface PackageInput { name: string; sessionsCount: number; price: number; validityDays: number }

export const apiListServicePackages = (storeId: string, serviceId: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/packages`) as Promise<Wrapped<ServicePackage[]>>).then((r) => r.data);
export const apiCreateServicePackage = (storeId: string, serviceId: string, body: PackageInput) =>
  client.post(`${base(storeId)}/services/${serviceId}/packages`, body) as Promise<unknown>;
export const apiUpdateServicePackage = (storeId: string, serviceId: string, packageId: string, body: Partial<PackageInput>) =>
  client.patch(`${base(storeId)}/services/${serviceId}/packages/${packageId}`, body) as Promise<unknown>;
export const apiArchiveServicePackage = (storeId: string, serviceId: string, packageId: string) =>
  client.delete(`${base(storeId)}/services/${serviceId}/packages/${packageId}`) as Promise<unknown>;

export const apiSellerRescheduleBooking = (storeId: string, id: string, body: { date: string; startTime: string }) =>
  client.patch(`${base(storeId)}/bookings/${id}/reschedule`, body) as Promise<unknown>;
export const apiRescheduleMyBooking = (storeId: string, id: string, body: { date: string; startTime: string }) =>
  client.patch(`/api/bookings/my/${id}/reschedule`, { ...body, storeId }) as Promise<unknown>;

export interface PublicServiceDetail extends PublicBookableService { packages?: ServicePackage[] }
export const apiPublicServiceDetail = (storeId: string, serviceId: string) =>
  (client.get(`/api/bookings/public/${storeId}/services/${serviceId}`) as Promise<Wrapped<PublicServiceDetail>>).then((r) => r.data);

export interface MyPackage {
  _id: string; packageId: string; serviceId: string; sessionsTotal: number; sessionsRemaining: number; purchasedAt: string; expiresAt: string;
  status: string; amountPaid: number; currency: string; service?: { name: string } | null;
}
export const apiMyPackages = (storeId: string) =>
  (client.get('/api/bookings/my/packages', { params: { storeId } }) as Promise<Wrapped<MyPackage[]>>).then((r) => r.data ?? []);
export const apiPurchasePackage = (storeId: string, packageId: string) =>
  client.post(`/api/bookings/packages/${packageId}/purchase`, { storeId }) as Promise<unknown>;
