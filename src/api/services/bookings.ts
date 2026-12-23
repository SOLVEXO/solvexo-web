import client from '../client';

export type LocationType = 'in_person' | 'virtual' | 'customer_address';
export type PaymentMode = 'online' | 'pay_later';
export type ServiceStatus = 'active' | 'inactive' | 'draft';

export interface InPersonAddress { addressLine1: string; city: string; phone: string }

export interface ServiceQuestion { id?: string; label: string; type: 'text' | 'longtext' | 'choice' | 'yesno' | 'consent' | 'file'; required: boolean; options: string[]; /** An ID number: hidden from limited staff and deleted after the trip. */ sensitive?: boolean }
export interface ServiceAddon { id?: string; name: string; price: number }
export interface BookingAnswer { questionId: string; label: string; answer: string; signedAt?: string }

export interface ServicePriceOption { id?: string; name: string; price: number; min: number; max: number }
export type BookingMode = 'slots' | 'departures' | 'rental';
export type RepeatEvery = 'week' | 'biweek' | 'month';
/** A kind of room (Single / Double ...): the extra is added once for each such room. */
export interface RoomType { id?: string; name: string; capacity: number; extra: number }
/** A place the team visits, and what the trip costs. */
export interface ServiceArea { id?: string; name: string; places: string[]; travelFee: number }
export interface JobPhoto { id: string; kind: string; at: string; url: string | null }
export interface JobView { jobStatus: string; jobLog: { status: string; at: string; by: string }[]; signOff: { name: string; at: string } | null; photos: JobPhoto[] }
export interface PublicJobView { jobStatus: string; steps: { status: string; at: string }[]; signOff: { name: string; at: string } | null; photos: JobPhoto[]; canSignOff: boolean }
export interface BookableService {
  _id: string;
  bookingMode?: BookingMode;
  rentalUnits?: number;
  rentalMinDays?: number;
  rentalMaxDays?: number;
  rentalDeposit?: number;
  priceOptions?: ServicePriceOption[];
  roomTypes?: RoomType[];
  assignment?: 'first' | 'round_robin';
  providersPerBooking?: number;
  meetingUrl?: string | null;
  serviceAreas?: ServiceArea[];
  arrivalWindowMinutes?: number;
  personQuestions?: ServiceQuestion[];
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
  bufferMinutes?: number;
  travelMinutes?: number;
  resourceIds?: string[];
  minNoticeHours?: number;
  maxAdvanceDays?: number;
  depositPercent?: number;
  /** Hours a seat is held while the advance is on its way (1-168). */
  advanceHoldHours?: number;
  /** The balance is due this many days before the start (0 = at the appointment). */
  balanceDueDaysBefore?: number;
  cancellationTiers?: CancellationTier[];
  priceRules?: PriceRule[];
  itinerary?: { title: string; text: string }[];
  included?: string[];
  excluded?: string[];
  questions?: ServiceQuestion[];
  addons?: ServiceAddon[];
  cancellationPolicy?: string;
  lateCancelPolicy?: 'block' | 'allow';
  noShowFeePercent?: number;
  maxPartySize?: number;
  images?: string[];
  status: ServiceStatus;
  hasAvailability?: boolean;
}

/** A weekend / season / evening / last-minute price rule. Every condition it has must hold; percentages add up. */
export interface PriceRule {
  id?: string; label: string; kind: 'surcharge' | 'discount'; percent?: number; amount?: number;
  when: { weekdays?: number[]; from?: string; to?: string; yearly?: boolean; timeFrom?: string; timeTo?: string; withinHours?: number };
}

/** Cancelling within `withinHours` of the start keeps `chargePercent` % of the price. */
export interface CancellationTier { withinHours: number; chargePercent: number }

export interface ServiceInput {
  name: string;
  bookingMode?: BookingMode;
  rentalUnits?: number;
  rentalMinDays?: number;
  rentalMaxDays?: number;
  rentalDeposit?: number;
  priceOptions?: ServicePriceOption[];
  roomTypes?: RoomType[];
  assignment?: 'first' | 'round_robin';
  providersPerBooking?: number;
  meetingUrl?: string;
  personQuestions?: ServiceQuestion[];
  images?: string[];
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
  bufferMinutes?: number;
  travelMinutes?: number;
  resourceIds?: string[];
  minNoticeHours?: number;
  maxAdvanceDays?: number;
  depositPercent?: number;
  advanceHoldHours?: number;
  balanceDueDaysBefore?: number;
  cancellationTiers?: CancellationTier[];
  priceRules?: PriceRule[];
  itinerary?: { title: string; text: string }[];
  included?: string[];
  excluded?: string[];
  questions?: ServiceQuestion[];
  addons?: ServiceAddon[];
  cancellationPolicy?: string;
  lateCancelPolicy?: 'block' | 'allow';
  noShowFeePercent?: number;
  maxPartySize?: number;
  status?: ServiceStatus;
}

export interface WeeklyRule { dayOfWeek: number; startTime: string; endTime: string }

export interface BookingRow {
  rentalEnd?: string | null; rentalDays?: number; rentalUnits?: number; deposit?: number; depositStatus?: string;
  _id: string;
  serviceId?: string;
  serviceName: string;
  buyer: { name?: string; email?: string; phone?: string | null };
  date: string;
  startTime: string;
  endTime: string;
  locationType: LocationType;
  meetingLink: string | null;
  price: number;
  currency: string;
  paymentProvider: string | null;
  tipAmount?: number;
  status: string;
  buyerNote: string | null;
  providerId?: string | null;
  providerName?: string | null;
  amountPaid?: number;
  balanceDue?: number;
  feeDue?: boolean;
  refundedAmount?: number;
  refundStatus?: 'refunded' | 'failed' | 'manual' | null;
  departureId?: string | null;
  endDate?: string | null;
  partySize?: number;
  priceLines?: { optionId: string; name: string; price: number; qty: number }[];
  people?: { answers: BookingAnswer[] }[];
  addons?: { id: string; name: string; price: number }[];
  answers?: BookingAnswer[];
  seriesId?: string | null;
  createdBy?: 'customer' | 'seller';
  /** Advance / balance requests with the customer's receipts (seller view). */
  payments?: SellerPayment[];
  holdExpiresAt?: string | null;
  /** Money the customer is owed back after a cancellation (you return it yourself). */
  refundDue?: number;
}

export interface SellerPayment {
  id: string; kind: 'advance' | 'balance' | 'share'; payerName?: string | null; amount: number; dueAt: string | null;
  status: 'awaiting' | 'submitted' | 'paid' | 'rejected' | 'void';
  reference: string | null; senderName: string | null; submissionCount: number; rejectionReason: string | null;
  hasProof: boolean; proofIsImage: boolean; paidAt: string | null; paidVia: 'proof' | 'seller' | null;
  audit: { at: string; action: string; by: string; note: string }[];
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
export const apiListSellerBookings = (storeId: string, params: { needs?: 'review' | 'advance_waiting' | 'balance_overdue'; status?: string; page?: number; limit?: number; from?: string; to?: string; providerId?: string; serviceId?: string }) =>
  (client.get(`${base(storeId)}/bookings`, { params }) as Promise<Wrapped<{ pagination: { page: number; limit: number; total: number; pages: number }; bookings: BookingRow[] }>>).then((r) => r.data);
export const apiConfirmBooking = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/confirm`, {}) as Promise<unknown>;
export const apiCompleteBooking = (storeId: string, id: string, tipAmount?: number) => client.patch(`${base(storeId)}/bookings/${id}/complete`, tipAmount ? { tipAmount } : {}) as Promise<unknown>;
export const apiSetBookingTip = (storeId: string, id: string, tipAmount: number) => client.patch(`${base(storeId)}/bookings/${id}/tip`, { tipAmount }) as Promise<unknown>;
export const apiCancelSellerBooking = (storeId: string, id: string, reason?: string) =>
  client.patch(`${base(storeId)}/bookings/${id}/cancel`, { reason }) as Promise<unknown>;
export const apiSetBookingMeetingLink = (storeId: string, id: string, meetingLink: string) =>
  client.patch(`${base(storeId)}/bookings/${id}/meeting-link`, { meetingLink }) as Promise<unknown>;

export interface SellerBookingInput {
  serviceId: string; date: string; startTime: string; customerName: string; customerEmail?: string; customerPhone?: string; providerId?: string;
  locationType?: LocationType; serviceAddress?: InPersonAddress; note?: string; partySize?: number; options?: { id: string; qty: number }[]; people?: Record<string, string>[]; addonIds?: string[]; answers?: Record<string, string>; paid?: boolean; repeatWeeks?: number;
  repeatEvery?: RepeatEvery; couponCode?: string; agentCode?: string; rooms?: { id: string; qty: number }[];
}
export const apiSellerCreateBooking = (storeId: string, body: SellerBookingInput) =>
  (client.post(`${base(storeId)}/bookings`, body) as Promise<Wrapped<{ booking: { _id: string }; repeats?: { booked: string[]; skipped: string[] } }>>).then((r) => r.data);
export const apiCancelBookingSeries = (storeId: string, id: string, reason?: string) =>
  client.patch(`${base(storeId)}/bookings/${id}/cancel-series`, { reason }) as Promise<unknown>;

export interface ClientRow { key: string; name: string; email: string; phone: string; visits: number; noShows: number; cancelled: number; upcoming: number; spent: number; lastVisit: string | null; hasNote: boolean }
export const apiListClients = (storeId: string, params: { q?: string; page?: number; limit?: number }) =>
  (client.get(`${base(storeId)}/clients`, { params }) as Promise<Wrapped<{ total: number; page: number; limit: number; clients: ClientRow[] }>>).then((r) => r.data);
export interface ClientDetail {
  key: string; name: string; email: string; phone: string; note: string;
  bookings: { _id: string; serviceName: string; date: string; startTime: string; status: string; price: number; currency: string; amountPaid: number; balanceDue: number; answers: BookingAnswer[]; people?: { answers: BookingAnswer[] }[] }[];
}
export const apiGetClient = (storeId: string, key: string) =>
  (client.get(`${base(storeId)}/clients/${encodeURIComponent(key)}`) as Promise<Wrapped<ClientDetail>>).then((r) => r.data);
export const apiSaveClientNote = (storeId: string, key: string, note: string) =>
  client.put(`${base(storeId)}/clients/${encodeURIComponent(key)}/note`, { note }) as Promise<unknown>;

export interface WaitlistRow { _id: string; serviceName: string; date: string; customerName: string | null; customerEmail: string | null; status: string; createdAt: string }
export const apiSellerWaitlist = (storeId: string) =>
  (client.get(`${base(storeId)}/waitlist`) as Promise<Wrapped<WaitlistRow[]>>).then((r) => r.data ?? []);

export interface BookingReport {
  from: string; to: string;
  totals: { bookings: number; collected: number; outstanding: number; cancelled: number; noShows: number; noShowRate: number; cancellationRate: number; newClients: number; returningClients: number };
  byStatus: Record<string, number>;
  byService: { id: string; name: string; count: number; revenue: number; noShows: number }[];
  byProvider: { id: string; name: string; count: number; revenue: number; commissionPercent: number; completedValue: number; commission: number; tips: number }[];
  byWeekday: number[]; byHour: number[];
}
export const apiBookingReport = (storeId: string, params: { from?: string; to?: string }) =>
  (client.get(`${base(storeId)}/reports`, { params }) as Promise<Wrapped<BookingReport>>).then((r) => r.data);
export const apiCalendarFeedLink = (storeId: string, providerId?: string) =>
  (client.get(`${base(storeId)}/calendar-feed`, { params: providerId ? { providerId } : {} }) as Promise<Wrapped<{ url: string }>>).then((r) => r.data.url);

// Customer side: waiting list
export const apiJoinWaitlist = (storeId: string, body: { serviceId: string; date: string; providerId?: string }) =>
  client.post('/api/bookings/waitlist', { ...body, storeId }) as Promise<{ message?: string }>;

export const apiSellerSlots = (storeId: string, serviceId: string, date: string, providerId?: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/slots`, { params: { date, ...(providerId ? { providerId } : {}) } }) as Promise<Wrapped<PublicSlot[]>>).then((r) => r.data ?? []);

export const apiMarkBookingNoShow = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/no-show`, {}) as Promise<unknown>;
export interface CheckInBooking {
  id: string; serviceName: string | null; date: string; startTime: string; endTime: string; customerName: string | null;
  partySize?: number; balanceDue?: number; currency?: string | null; checkedInAt?: string | null;
}
export type CheckInResult =
  | { result: 'ok' | 'already_used'; booking: CheckInBooking }
  | { result: 'void'; status: string; booking: CheckInBooking }
  | { result: 'not_found' };
export const apiCheckInBooking = (storeId: string, code: string) =>
  (client.post(`${base(storeId)}/bookings/check-in`, { code }) as Promise<Wrapped<CheckInResult>>).then((r) => r.data);
export const apiBookingJob = (storeId: string, id: string) => (client.get(`${base(storeId)}/bookings/${id}/job`) as Promise<Wrapped<JobView>>).then((r) => r.data);
export const apiBookingJobStatus = (storeId: string, id: string, status: string) => client.patch(`${base(storeId)}/bookings/${id}/job-status`, { status }) as Promise<unknown>;
export const apiBookingJobPhotoUpload = (storeId: string, id: string, file: File, kind: string) => {
  const fd = new FormData(); fd.append('file', file); fd.append('kind', kind);
  return client.post(`${base(storeId)}/bookings/${id}/job-photos`, fd) as Promise<unknown>;
};
export const apiBookingJobPhotoRemove = (storeId: string, id: string, photoId: string) => client.delete(`${base(storeId)}/bookings/${id}/job-photos/${photoId}`) as Promise<unknown>;
export const apiManageJob = (token: string) => (client.get(`/api/bookings/manage/${encodeURIComponent(token)}/job`) as Promise<Wrapped<PublicJobView>>).then((r) => r.data);
export const apiManageSignOff = (token: string, name: string) => client.post(`/api/bookings/manage/${encodeURIComponent(token)}/sign-off`, { name }) as Promise<unknown>;
export interface QuoteLine { id?: string; label: string; amount: number; paid?: boolean }
export interface QuoteRow {
  _id: string; serviceName: string; customerName: string; customerEmail: string; customerPhone: string; details: string; budget: string; preferredWhen: string; address: string;
  status: string; state: string; lines: QuoteLine[]; total: number; currency: string; message: string; validUntil: string | null; createdAt: string; declineReason: string; bookingId: string | null;
}
export interface PublicQuote { storeName: string; serviceName: string; details: string; status: string; lines: QuoteLine[]; total: number; currency: string; message: string; validUntil: string | null; declineReason: string }
export const apiListQuotes = (storeId: string, status?: string) => (client.get(`${base(storeId)}/quotes`, { params: status ? { status } : {} }) as Promise<Wrapped<QuoteRow[]>>).then((r) => r.data);
export const apiSendQuote = (storeId: string, id: string, body: { lines: QuoteLine[]; message: string; validDays: number }) => client.post(`${base(storeId)}/quotes/${id}/send`, body) as Promise<unknown>;
export const apiMarkQuoteLine = (storeId: string, id: string, lineId: string, paid: boolean) => client.patch(`${base(storeId)}/quotes/${id}/lines/${lineId}`, { paid }) as Promise<unknown>;
export const apiCloseQuote = (storeId: string, id: string) => client.patch(`${base(storeId)}/quotes/${id}/close`, {}) as Promise<unknown>;
export const apiLinkQuoteBooking = (storeId: string, id: string, bookingId: string) => client.patch(`${base(storeId)}/quotes/${id}/booking`, { bookingId }) as Promise<unknown>;
export const apiCreateQuoteBooking = (storeId: string, id: string, body: { date: string; startTime: string }) => client.post(`${base(storeId)}/quotes/${id}/create-booking`, body) as Promise<unknown>;
export const apiRequestQuote = (storeId: string, body: { serviceId?: string; customerName: string; customerEmail: string; customerPhone?: string; details: string; budget?: string; preferredWhen?: string; address?: string }) =>
  client.post(`/api/bookings/public/${storeId}/quotes`, body) as Promise<unknown>;
export const apiViewQuote = (token: string) => (client.get(`/api/bookings/quotes/view/${encodeURIComponent(token)}`) as Promise<Wrapped<PublicQuote>>).then((r) => r.data);
export const apiAcceptQuote = (token: string) => client.post(`/api/bookings/quotes/view/${encodeURIComponent(token)}/accept`, {}) as Promise<unknown>;
export const apiDeclineQuote = (token: string, reason: string) => client.post(`/api/bookings/quotes/view/${encodeURIComponent(token)}/decline`, { reason }) as Promise<unknown>;
export interface RentalQuote { cardAvailable?: boolean; days: number; quantity: number; free: number; subtotal: number; deposit: number; currency: string }
export const apiRentalQuote = (storeId: string, serviceId: string, from: string, to: string, quantity: number) =>
  (client.get(`/api/bookings/public/${storeId}/services/${serviceId}/rental-quote`, { params: { from, to, quantity }, toast: false } as any) as Promise<Wrapped<RentalQuote>>).then((r) => r.data);
export const apiRent = (storeId: string, serviceId: string, body: { from: string; to: string; quantity: number; customerName: string; customerEmail: string; customerPhone: string; note?: string; payment?: 'card' | 'pickup' }) =>
  (client.post(`/api/bookings/public/${storeId}/services/${serviceId}/rent`, body) as Promise<Wrapped<{ bookingId: string; manageToken: string; days: number; subtotal: number; deposit: number; currency: string; checkoutUrl?: string }>>).then((r) => r.data);
export const apiSetRentalDeposit = (storeId: string, id: string, status: string) => client.patch(`${base(storeId)}/bookings/${id}/deposit`, { status }) as Promise<unknown>;
export const apiUndoBookingCheckIn = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/undo-check-in`, {}) as Promise<unknown>;
export const apiMarkBookingBalancePaid = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/balance-paid`, {}) as Promise<unknown>;

// ── Seller: staff (the people who take appointments) ─────────────────────────
export interface ProviderException { date: string; type: 'closed' | 'custom'; customStart?: string | null; customEnd?: string | null }
export interface ServiceProvider {
  _id: string; name: string; image: string | null; serviceIds: string[]; status: 'active' | 'inactive'; staffId?: string | null; commissionPercent?: number;
  weeklyRules: WeeklyRule[]; exceptions: ProviderException[];
}
export interface ProviderInput { commissionPercent?: number; staffId?: string; name?: string; image?: string; serviceIds?: string[]; weeklyRules?: WeeklyRule[]; exceptions?: ProviderException[]; status?: 'active' | 'inactive' }
export const apiListProviders = (storeId: string) =>
  (client.get(`${base(storeId)}/providers`) as Promise<Wrapped<ServiceProvider[]>>).then((r) => (r.data ?? []).map((p) => ({ ...p, exceptions: (p.exceptions ?? []).map((e) => ({ ...e, date: String(e.date).slice(0, 10) })) })));
export const apiCreateProvider = (storeId: string, body: ProviderInput) => client.post(`${base(storeId)}/providers`, body) as Promise<unknown>;
export const apiUpdateProvider = (storeId: string, id: string, body: ProviderInput) => client.patch(`${base(storeId)}/providers/${id}`, body) as Promise<unknown>;
export const apiRemoveProvider = (storeId: string, id: string) =>
  (client.delete(`${base(storeId)}/providers/${id}`) as Promise<Wrapped<{ upcomingBookings: number }>>).then((r) => r.data?.upcomingBookings ?? 0);

// ── Seller: agents (partners who bring customers, paid a commission) ─────────
export interface BookingAgent { _id: string; name: string; code: string; commissionPercent: number; email: string | null; phone: string | null; note: string | null; status: 'active' | 'inactive' }
export interface AgentInput { name?: string; code?: string; commissionPercent?: number; email?: string; phone?: string; note?: string; status?: 'active' | 'inactive' }
export interface AgentReportRow { agentId: string; name: string; code: string; bookings: number; completedValue: number; commission: number; paid: number; owed: number }
export const apiListAgents = (storeId: string) => (client.get(`${base(storeId)}/agents`) as Promise<Wrapped<BookingAgent[]>>).then((r) => r.data ?? []);
export const apiCreateAgent = (storeId: string, body: AgentInput) => client.post(`${base(storeId)}/agents`, body) as Promise<unknown>;
export const apiUpdateAgent = (storeId: string, id: string, body: AgentInput) => client.patch(`${base(storeId)}/agents/${id}`, body) as Promise<unknown>;
export const apiRemoveAgent = (storeId: string, id: string) => client.delete(`${base(storeId)}/agents/${id}`) as Promise<unknown>;
export const apiAgentsReport = (storeId: string, params: { from?: string; to?: string }) =>
  (client.get(`${base(storeId)}/agents-report`, { params }) as Promise<Wrapped<{ from: string; to: string; agents: AgentReportRow[] }>>).then((r) => r.data);
export const apiMarkAgentPaid = (storeId: string, id: string, to?: string) => client.patch(`${base(storeId)}/agents/${id}/mark-paid`, { ...(to ? { to } : {}) }) as Promise<unknown>;

// ── Seller: discount codes and gift certificates ─────────────────────────────
export type CouponKind = 'percent' | 'fixed' | 'certificate';
export interface BookingCoupon { _id: string; code: string; kind: CouponKind; value: number; balance: number; minPrice: number; maxUses: number; usedCount: number; status: 'active' | 'inactive'; endsAt: string | null; note: string | null }
export interface CouponInput { kind?: CouponKind; code?: string; value?: number; minPrice?: number; serviceIds?: string[]; maxUses?: number; startsAt?: string | null; endsAt?: string | null; note?: string; recipientEmail?: string; status?: 'active' | 'inactive' }
export const apiListCoupons = (storeId: string) => (client.get(`${base(storeId)}/coupons`) as Promise<Wrapped<BookingCoupon[]>>).then((r) => r.data ?? []);
export const apiCreateCoupon = (storeId: string, body: CouponInput) => client.post(`${base(storeId)}/coupons`, body) as Promise<unknown>;
export const apiUpdateCoupon = (storeId: string, id: string, body: CouponInput) => client.patch(`${base(storeId)}/coupons/${id}`, body) as Promise<unknown>;
export const apiRemoveCoupon = (storeId: string, id: string) => client.delete(`${base(storeId)}/coupons/${id}`) as Promise<unknown>;

// ── Customer: manage one booking through the link in the email (no login) ────
export interface ManagedBooking {
  id: string; storeId: string; serviceId: string; departureId?: string | null; storeName: string; timeZone?: string; serviceName: string; durationMinutes: number | null; providerName: string | null;
  date: string; startTime: string; endTime: string; status: string; locationType: LocationType; meetingLink: string | null;
  price: number; currency: string; amountPaid: number; balanceDue: number; cancellationWindowHours: number; canChange: boolean;
  /** What the customer shows at the door; only for a confirmed or completed booking. */
  checkInCode?: string | null; arrivalWindowEnd?: string | null; travelFee?: number; jobStatus?: string | null; checkedInAt?: string | null;
  /** Set while the booking waits for its advance: the seat is held until then. */
  holdExpiresAt?: string | null;
  /** What the store still has to give back after a cancellation. */
  refundDue?: number;
  payments?: PublicPaymentRequest[];
}

/** What the customer sees of an advance / balance request (never the seller's notes or the receipt file). */
export interface PublicPaymentRequest {
  id: string; kind: 'advance' | 'balance' | 'share'; amount: number; dueAt: string | null;
  /** Only for a group member's share. */
  payerName?: string | null; shareToken?: string | null;
  status: 'awaiting' | 'submitted' | 'paid' | 'rejected' | 'void';
  instructions: { label: string; details: string }[];
  reference: string | null; senderName: string | null; submissionsLeft: number; rejectionReason: string | null; hasProof: boolean; paidAt: string | null;
}
export const apiManageSubmitPaymentProof = (token: string, paymentId: string, body: { file?: File | null; reference?: string; senderName?: string }) => {
  const fd = new FormData();
  if (body.file) fd.append('file', body.file);
  if (body.reference) fd.append('reference', body.reference);
  if (body.senderName) fd.append('senderName', body.senderName);
  return (client.post(`/api/bookings/manage/${encodeURIComponent(token)}/payments/${paymentId}/proof`, fd) as Promise<Wrapped<PublicPaymentRequest[]>>).then((r) => r.data);
};
export interface SharePublicView { storeName: string; serviceName: string; date: string; startTime: string; currency: string; bookingStatus: string; leaderName: string | null; payment: PublicPaymentRequest }
export const apiShareGet = (shareToken: string) => (client.get(`/api/bookings/share/${encodeURIComponent(shareToken)}`) as Promise<Wrapped<SharePublicView>>).then((r) => r.data);
export const apiShareSubmitProof = (shareToken: string, body: { file?: File | null; reference?: string; senderName?: string }) => {
  const fd = new FormData();
  if (body.file) fd.append('file', body.file);
  if (body.reference) fd.append('reference', body.reference);
  if (body.senderName) fd.append('senderName', body.senderName);
  return client.post(`/api/bookings/share/${encodeURIComponent(shareToken)}/proof`, fd) as Promise<unknown>;
};
export const apiManageCreateShares = (token: string, shares: { name?: string; email?: string; amount?: number }[]) =>
  client.post(`/api/bookings/manage/${encodeURIComponent(token)}/shares`, { shares }) as Promise<unknown>;
export const apiManageVoidShare = (token: string, paymentId: string) => client.delete(`/api/bookings/manage/${encodeURIComponent(token)}/shares/${paymentId}`) as Promise<unknown>;
export const apiManageGetBooking = (token: string) =>
  (client.get(`/api/bookings/manage/${encodeURIComponent(token)}`) as Promise<Wrapped<ManagedBooking>>).then((r) => r.data);
export const apiManageCancelBooking = (token: string, reason?: string) =>
  client.patch(`/api/bookings/manage/${encodeURIComponent(token)}/cancel`, { reason }) as Promise<unknown>;
export const apiManageRescheduleBooking = (token: string, body: { date: string; startTime: string } | { departureId: string }) =>
  client.patch(`/api/bookings/manage/${encodeURIComponent(token)}/reschedule`, body) as Promise<unknown>;

// ── Buyer (storefront) ───────────────────────────────────────────────────────
export interface PublicProvider { _id: string; name: string; image: string | null }
export interface PublicBookableService extends BookableService { images?: string[]; providers?: PublicProvider[]; timeZone?: string }

/** A fixed date of a service that sells seats (a trip, a class, a multi-day stay). */
export interface ServiceDeparture { minSeats?: number; decideHoursBefore?: number; runDecision?: 'pending' | 'confirmed' | 'cancelled'; guide?: string; vehicle?: string; price?: number | null; _id: string; label: string; date: string; endDate: string | null; startTime: string; capacity: number; cutoffHours?: number; status?: 'open' | 'closed' | 'cancelled'; seatsTaken?: number; seatsLeft: number }
export interface DepartureInput { minSeats?: number; decideHoursBefore?: number; guide?: string; vehicle?: string; price?: number | null; date?: string; endDate?: string | null; startTime?: string; capacity?: number; cutoffHours?: number; label?: string; status?: 'open' | 'closed' | 'cancelled' }
export interface ManifestBooking { _id: string; customerName: string; customerPhone: string; customerEmail: string; partySize: number; status: string; price: number; amountPaid: number; balanceDue: number; note: string; people: Record<string, string>[]; answers: Record<string, string> }
export interface DepartureManifest { departure: ServiceDeparture & { _id: string }; bookings: ManifestBooking[] }
export const apiDepartureManifest = (storeId: string, serviceId: string, id: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/departures/${id}/manifest`) as Promise<Wrapped<DepartureManifest>>).then((r) => r.data);
export const apiDecideDeparture = (storeId: string, serviceId: string, id: string, action: 'confirm' | 'cancel') =>
  client.post(`${base(storeId)}/services/${serviceId}/departures/${id}/decide`, { action }) as Promise<unknown>;
export const apiListDepartures = (storeId: string, serviceId: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/departures`) as Promise<Wrapped<ServiceDeparture[]>>).then((r) => r.data);
export const apiCreateDeparture = (storeId: string, serviceId: string, body: DepartureInput) =>
  client.post(`${base(storeId)}/services/${serviceId}/departures`, body) as Promise<unknown>;
export const apiUpdateDeparture = (storeId: string, serviceId: string, id: string, body: DepartureInput) =>
  client.patch(`${base(storeId)}/services/${serviceId}/departures/${id}`, body) as Promise<unknown>;
export const apiDeleteDeparture = (storeId: string, serviceId: string, id: string) =>
  client.delete(`${base(storeId)}/services/${serviceId}/departures/${id}`) as Promise<unknown>;
export const apiPublicServiceDepartures = (storeId: string, serviceId: string) =>
  (client.get(`/api/bookings/public/${storeId}/services/${serviceId}/departures`) as Promise<Wrapped<ServiceDeparture[]>>).then((r) => r.data);

export const apiPublicBookableServices = (storeId: string) =>
  (client.get(`/api/bookings/public/${storeId}/services`) as Promise<Wrapped<PublicBookableService[]>>).then((r) => r.data);
export interface PublicSlot { startTime: string; endTime: string; spotsLeft?: number; capacity?: number; providerIds?: string[] }
export const apiPublicServiceSlots = (storeId: string, serviceId: string, date: string, providerId?: string) =>
  (client.get(`/api/bookings/public/${storeId}/services/${serviceId}/slots`, { params: { date, ...(providerId ? { providerId } : {}) } }) as Promise<Wrapped<PublicSlot[] | { slots: PublicSlot[] }>>).then((r) => (Array.isArray(r.data) ? r.data : r.data?.slots ?? []));
export const apiBookAppointment = (
  storeId: string,
  body: {
    serviceId: string; date: string; startTime: string; locationType?: LocationType; serviceAddress?: InPersonAddress; buyerNote?: string; packagePurchaseId?: string; providerId?: string;
    answers?: Record<string, string>; acceptPolicy?: boolean; partySize?: number; departureId?: string; options?: { id: string; qty: number }[]; people?: Record<string, string>[]; addonIds?: string[]; phone?: string; repeatWeeks?: number; extraServiceIds?: string[]; agentCode?: string; rooms?: { id: string; qty: number }[]; couponCode?: string; repeatEvery?: RepeatEvery;
  },
) => client.post('/api/bookings/book', { ...body, storeId }) as Promise<Wrapped<{ booking: { _id: string; status: string }; repeats?: { booked: string[]; skipped: string[] }; extras?: { booked: string[]; skipped: string[] }; awaitingAdvance?: boolean; manageToken?: string }>>;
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

export type PackagePayMode = 'online' | 'pay_later';
export interface ServicePackage { _id: string; name: string; sessionsCount: number; price: number; currency: string; validityDays: number; status: 'active' | 'archived'; paymentMode?: PackagePayMode | null; /** Set by the server on the public list: true when the customer pays the store directly. */ paysLater?: boolean }
export interface PackageInput { name: string; sessionsCount: number; price: number; validityDays: number; paymentMode?: PackagePayMode }

export const apiListServicePackages = (storeId: string, serviceId: string) =>
  (client.get(`${base(storeId)}/services/${serviceId}/packages`) as Promise<Wrapped<ServicePackage[]>>).then((r) => r.data);
export const apiCreateServicePackage = (storeId: string, serviceId: string, body: PackageInput) =>
  client.post(`${base(storeId)}/services/${serviceId}/packages`, body) as Promise<unknown>;
export const apiUpdateServicePackage = (storeId: string, serviceId: string, packageId: string, body: Partial<PackageInput>) =>
  client.patch(`${base(storeId)}/services/${serviceId}/packages/${packageId}`, body) as Promise<unknown>;
export const apiArchiveServicePackage = (storeId: string, serviceId: string, packageId: string) =>
  client.delete(`${base(storeId)}/services/${serviceId}/packages/${packageId}`) as Promise<unknown>;

export const apiSellerRescheduleBooking = (storeId: string, id: string, body: { date: string; startTime: string } | { departureId: string }) =>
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

// ── Store-wide booking rules (guest booking, holidays) and ready-made setups ───────────────────────────────────────────
export type GuestRule = 'required' | 'optional' | 'hidden';
export interface BookingSettings {
  smsReminders?: boolean;
  /** Days after a booking ends before private answers (ID numbers) are deleted. */
  sensitiveRetentionDays?: number;
  allowGuest: boolean;
  guestName: GuestRule;
  guestPhone: GuestRule;
  guestEmail: GuestRule;
  guestNote: GuestRule;
  closedDays: { date: string; reason: string }[];
}
export interface PublicBookingSettings {
  allowGuest: boolean;
  fields: { name: GuestRule; phone: GuestRule; email: GuestRule; note: GuestRule };
  closedDays: string[];
  /** The store has agents, so the booking page asks for an optional agent code. */
  hasAgents?: boolean;
}
export const apiPublicBookingSettings = (storeId: string) =>
  (client.get(`/api/bookings/public/${storeId}/settings`) as Promise<PublicBookingSettings>);
export const apiGetBookingSettings = (storeId: string) =>
  (client.get(`${base(storeId)}/settings`) as Promise<Wrapped<BookingSettings>>).then((r) => r.data);
export const apiSaveBookingSettings = (storeId: string, patch: Partial<BookingSettings>) =>
  (client.put(`${base(storeId)}/settings`, patch) as Promise<Wrapped<BookingSettings> & { conflicts: { date: string; count: number }[] }>);
export interface BookingStarter { key: string; label: string; services: string[] }
export const apiListBookingStarters = (storeId: string) =>
  (client.get(`${base(storeId)}/starters`) as Promise<Wrapped<BookingStarter[]>>).then((r) => r.data ?? []);
export const apiApplyBookingStarter = (storeId: string, key: string) =>
  (client.post(`${base(storeId)}/starters/${key}`, {}) as Promise<Wrapped<{ created: string[]; skipped: string[]; currency: string }>>).then((r) => r.data);

// ── Reviews of finished appointments ────────────────────────────────────────────────────────────────────────────────
export interface PublicServiceReviews { average: number; count: number; reviews: { rating: number; comment: string; displayName: string }[] }
export const apiPublicServiceReviews = (storeId: string, serviceId: string) =>
  client.get(`/api/bookings/public/${storeId}/services/${serviceId}/reviews`) as Promise<PublicServiceReviews>;
export const apiManageReviewState = (token: string) =>
  client.get(`/api/bookings/manage/${token}/review`) as Promise<{ canReview: boolean; review: { rating: number; comment: string } | null }>;
export const apiManageSendReview = (token: string, body: { rating: number; comment?: string }) =>
  client.post(`/api/bookings/manage/${token}/review`, body) as Promise<unknown>;
export interface BookingReviewRow { _id: string; rating: number; comment: string; displayName: string; hidden: boolean; serviceName: string; createdAt: string }
export const apiListBookingReviews = (storeId: string, page = 1) =>
  (client.get(`${base(storeId)}/reviews`, { params: { page } }) as Promise<Wrapped<{ items: BookingReviewRow[]; total: number; page: number; limit: number }>>).then((r) => r.data);
export const apiHideBookingReview = (storeId: string, id: string, hidden: boolean) =>
  client.patch(`${base(storeId)}/reviews/${id}`, { hidden }) as Promise<unknown>;

// ── Rooms / equipment ───────────────────────────────────────────────────────────────────────────────────────────────
export interface ServiceResource { _id: string; name: string; status: 'active' | 'inactive' }
export const apiListResources = (storeId: string) => (client.get(`${base(storeId)}/resources`) as Promise<Wrapped<ServiceResource[]>>).then((r) => r.data ?? []);
export const apiCreateResource = (storeId: string, name: string) => client.post(`${base(storeId)}/resources`, { name }) as Promise<unknown>;
export const apiRenameResource = (storeId: string, id: string, name: string) => client.patch(`${base(storeId)}/resources/${id}`, { name }) as Promise<unknown>;
export const apiRemoveResource = (storeId: string, id: string) => client.delete(`${base(storeId)}/resources/${id}`) as Promise<unknown>;

// ── Files a customer attaches to a booking form ─────────────────────────────────────────────────────────────────────
export interface IntakeFileRef { id: string; name: string; t: 'image' | 'raw' }
/** The answer to a file question is a JSON list of what the upload returned (the server checks every id again when booking). */
export const parseIntakeAnswer = (answer: string): IntakeFileRef[] | null => {
  if (!answer.startsWith('[')) return null;
  try { const v = JSON.parse(answer); return Array.isArray(v) && v.every((f) => f && typeof f.id === 'string' && f.id.startsWith('private/booking-intake/')) ? v as IntakeFileRef[] : null; } catch { return null; }
};
export const apiPublicIntakeUpload = (storeId: string, file: File) => {
  const fd = new FormData(); fd.append('file', file);
  return (client.post(`/api/bookings/public/${storeId}/intake-upload`, fd) as Promise<Wrapped<IntakeFileRef & { size: number }>>).then((r) => r.data);
};
export const apiIntakeFileUrl = (storeId: string, bookingId: string, fileId: string) =>
  (client.get(`${base(storeId)}/bookings/${bookingId}/intake-file`, { params: { fileId } }) as Promise<Wrapped<{ url: string }>>).then((r) => r.data.url);

/** The time on a slot button; a group class also says how many seats are left. */
export const slotText = (sl: PublicSlot, left: (n: number) => string) => (sl.capacity && sl.capacity > 1 && sl.spotsLeft != null ? sl.startTime + ' · ' + left(sl.spotsLeft) : sl.startTime);

// ── Packages the client will pay for at the store (seller side) ─────────────────────────────────────────────────────────
export interface PackagePurchaseRow {
  _id: string; packageName: string; serviceName: string; buyerName: string; buyerEmail: string; sessionsTotal: number; sessionsRemaining: number;
  amountPaid: number; amountDue: number; currency: string; status: 'awaiting_payment' | 'active' | 'expired' | 'fully_used' | 'cancelled'; createdAt: string; expiresAt: string;
}
export const apiListPackagePurchases = (storeId: string, status?: string) =>
  (client.get(`${base(storeId)}/package-purchases`, { params: status ? { status } : {} }) as Promise<Wrapped<PackagePurchaseRow[]>>).then((r) => r.data ?? []);
export const apiMarkPackagePaid = (storeId: string, id: string) => client.patch(`${base(storeId)}/package-purchases/${id}/paid`, {}) as Promise<unknown>;
export const apiCancelPendingPackage = (storeId: string, id: string) => client.patch(`${base(storeId)}/package-purchases/${id}/cancel`, {}) as Promise<unknown>;

// ── Google Calendar link (seller) ──────────────────────────────────────────────────────────────────────────────────────
export interface GoogleCalendarStatus {
  configured: boolean; connected: boolean; blockBusy: boolean; createMeet: boolean;
  status: 'active' | 'error' | null; lastError: string | null; connectedAt: string | null; redirectUri: string;
}
export const apiGetGoogleCalendar = (storeId: string) =>
  (client.get(`${base(storeId)}/google-calendar`) as Promise<Wrapped<GoogleCalendarStatus>>).then((r) => r.data);
export const apiConnectGoogleCalendar = (storeId: string) =>
  (client.post(`${base(storeId)}/google-calendar/connect`, {}) as Promise<Wrapped<{ url: string }>>).then((r) => r.data);
export const apiUpdateGoogleCalendar = (storeId: string, body: { blockBusy?: boolean; createMeet?: boolean }) =>
  client.patch(`${base(storeId)}/google-calendar`, body) as Promise<unknown>;
export const apiDisconnectGoogleCalendar = (storeId: string) => client.delete(`${base(storeId)}/google-calendar`) as Promise<unknown>;

// ── Seller: advance / balance receipts ───────────────────────────────────────
const pay = (storeId: string, id: string, paymentId: string) => `${base(storeId)}/bookings/${id}/payments/${paymentId}`;
export const apiApproveBookingPayment = (storeId: string, id: string, paymentId: string) => client.patch(`${pay(storeId, id, paymentId)}/approve`, {}) as Promise<unknown>;
export const apiMarkBookingPaymentPaid = (storeId: string, id: string, paymentId: string) => client.patch(`${pay(storeId, id, paymentId)}/mark-paid`, {}) as Promise<unknown>;
export const apiRejectBookingPayment = (storeId: string, id: string, paymentId: string, reason: string) => client.patch(`${pay(storeId, id, paymentId)}/reject`, { reason }) as Promise<unknown>;
export const apiBookingPaymentProofUrl = (storeId: string, id: string, paymentId: string) =>
  (client.get(`${pay(storeId, id, paymentId)}/proof-url`) as Promise<Wrapped<{ url: string }>>).then((r) => r.data.url);
export const apiBookingRefundReturned = (storeId: string, id: string) => client.patch(`${base(storeId)}/bookings/${id}/refund-returned`, {}) as Promise<unknown>;

// ── Customer: the exact price of a choice (rules applied by the server) ──────
export interface BookingQuote {
  currency: string; party: number; roomExtra?: number; couponDiscount?: number; couponError?: string | null; subtotal: number; total: number; advance: number; balance: number;
  adjustments: { id: string; label: string; amount: number }[];
}
export const apiQuoteBooking = (storeId: string, serviceId: string, body: { date?: string; startTime?: string; options?: { id: string; qty: number }[]; partySize?: number; addonIds?: string[]; departureId?: string; rooms?: { id: string; qty: number }[]; couponCode?: string }) =>
  (client.post(`/api/bookings/public/${storeId}/services/${serviceId}/quote`, body) as Promise<Wrapped<BookingQuote>>).then((r) => r.data);
