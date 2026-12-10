import client from '../client';
import { ENDPOINTS } from '../endpoints';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// Real, store-wide taxonomy benchmarked against Shopify's actual live
// "Store permissions" list (110 permissions across 19 categories, verified
// this session) — see the staff-permissions project plan for the full
// matrix and every disclosed merge/gap. Must stay in sync with the
// backend's `STAFF_PERMISSIONS` (`solvexo-api/src/staff/schemas/staff-member.schema.ts`).
export const STAFF_PERMISSIONS = [
  'home.view',
  'orders.view', 'orders.export', 'orders.fulfill', 'orders.capture_payment',
  'orders.buy_shipping_label', 'orders.return', 'orders.abandoned_checkouts', 'orders.cancel', 'orders.edit',
  'orders.refund', 'orders.record_payment', 'orders.disputes_manage',
  'draft_orders.view', 'draft_orders.manage', 'draft_orders.mark_paid',
  'products.view', 'products.create', 'products.view_cost', 'products.export', 'products.delete', 'products.edit', 'products.edit_price', 'products.edit_cost',
  'inventory.view', 'inventory.adjust', 'inventory.receive', 'inventory.transfer',
  'inventory.count', 'inventory.approve', 'purchase_orders.manage',
  'giftcards.view', 'giftcards.deactivate', 'giftcards.manage',
  'customers.view', 'customers.export', 'customers.edit',
  'reviews.manage',
  'collections.manage', 'categories.manage',
  'activity_log.view',
  'digital.view', 'digital.manage', 'members.manage', 'courses.manage', 'licenses.manage',
  'bookings.view', 'bookings.manage',
  'b2b.view', 'b2b.manage',
  'khata.view', 'khata.manage',
  'accounting.view', 'accounting.manage',
  'fulfillment.view', 'fulfillment.manage',
  'product_subscriptions.view', 'product_subscriptions.manage',
  'checkout_rules.view', 'checkout_rules.manage',
  'experiments.view', 'experiments.manage',
  'apps.view', 'apps.manage',
  'pos.view', 'pos.sales.manage', 'pos.refund', 'pos.cash.manage', 'pos.team.manage', 'pos.devices.manage', 'pos.reports.view', 'pos.settings.manage',
  'analytics.view',
  'marketing.manage', 'discounts.manage',
  'content.menus.manage', 'content.metaobjects.manage', 'files.manage',
  'onlinestore.themes.manage', 'onlinestore.content.manage',
  'settings.billing.view', 'settings.billing.manage', 'settings.general.manage', 'settings.taxes.manage',
  'settings.shipping.manage', 'settings.locations.manage',
  'settings.domains.manage', 'settings.pixels.manage', 'settings.payments.manage',
  'finance.payouts.view', 'finance.payments.manage', 'finance.tax_documents.manage',
  'messaging.view', 'messaging.manage',
  'loyalty.view', 'loyalty.manage', 'loyalty.points.award',
  'seo.view', 'seo.manage',
  'staff.manage',
  // Settings → Move from Shopify / Move from WordPress (shown in the Settings group)
  'store_moves.manage',
] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<StaffPermission, string> = {
  'home.view': 'View dashboard',
  'orders.view': 'View orders',
  'orders.export': 'Export orders',
  'orders.fulfill': 'Fulfill & ship orders',
  'orders.capture_payment': 'Capture payments',
  'orders.buy_shipping_label': 'Buy shipping labels',
  'orders.return': 'View & process returns',
  'orders.abandoned_checkouts': 'Manage abandoned checkouts',
  'orders.cancel': 'Cancel orders',
  'orders.edit': 'Edit orders',
  'orders.refund': 'Issue refunds to the original payment method',
  'orders.record_payment': 'Record manual payments on orders',
  'orders.disputes_manage': 'View & respond to payment disputes',
  'draft_orders.view': 'View draft orders',
  'draft_orders.manage': 'Create, edit, send & delete draft orders',
  'draft_orders.mark_paid': 'Mark draft orders as paid',
  'products.view': 'View products',
  'products.create': 'Create & duplicate products (incl. CSV import)',
  'products.view_cost': 'View product cost prices',
  'products.export': 'Export products',
  'products.delete': 'Delete products',
  'products.edit': 'Edit products (name, description, images, etc.)',
  'products.edit_price': 'Edit product prices',
  'products.edit_cost': 'Edit product cost prices',
  'inventory.view': 'View inventory',
  'inventory.adjust': 'Adjust stock',
  'inventory.receive': 'Receive purchase orders',
  'inventory.transfer': 'Ship / receive transfers',
  'inventory.count': 'Run stock counts',
  'inventory.approve': 'Approve staff stock adjustments',
  'purchase_orders.manage': 'Manage purchase orders & suppliers',
  'giftcards.view': 'View & send gift cards',
  'giftcards.deactivate': 'Deactivate gift cards',
  'giftcards.manage': 'Issue gift cards & adjust balances',
  'customers.view': 'View customers',
  'reviews.manage': 'Reply to, approve & hide product reviews',
  'collections.manage': 'Create & manage collections',
  'categories.manage': 'Create & manage categories',
  'activity_log.view': 'View the store activity log',
  'bookings.view': 'View appointments, calendar and services',
  'bookings.manage': 'Create, confirm, move and cancel appointments; manage services and team',
  'digital.view': 'View digital sales, downloads and delivery log',
  'digital.manage': 'Manage digital access (resend, reset limit, revoke) and file versions',
  'members.manage': 'Manage membership plans and subscribers',
  'courses.manage': 'Create and manage courses',
  'licenses.manage': 'Manage license keys',
  'b2b.view': 'View wholesale companies, catalogs and applications',
  'b2b.manage': 'Manage wholesale companies, catalogs and applications',
  'khata.view': 'View customer credit accounts (khata) and statements',
  'khata.manage': 'Record credit sales, payments and adjustments in the khata',
  'accounting.view': 'View the books: journal, trial balance and account ledgers',
  'accounting.manage': 'Set up accounting, enter opening balances and journal entries, reverse entries',
  'fulfillment.view': 'View fulfilment services (3PL) and their requests',
  'fulfillment.manage': 'Connect fulfilment services and send orders to them',
  'product_subscriptions.view': 'View subscription plans and customer subscriptions',
  'product_subscriptions.manage': 'Create subscription plans and pause or cancel subscriptions',
  'checkout_rules.view': 'View checkout rules and checkout branding',
  'checkout_rules.manage': 'Create and change checkout rules and checkout branding',
  'experiments.view': 'View A/B experiments and their results',
  'experiments.manage': 'Create, start and stop A/B experiments and pick winners',
  'apps.view': 'See installed apps and open their pages',
  'apps.manage': 'Install and remove apps (they get API access to the store)',
  'store_moves.manage': 'Move a store from Shopify or WordPress: connect it, run the move, invite customers',
  'pos.view': 'View the POS back office: today, sales, shifts, devices and team',
  'pos.sales.manage': 'Share receipts and resolve POS sales flagged for review',
  'pos.refund': 'Refund and void POS sales',
  'pos.cash.manage': 'Move cash in or out of a drawer and force-close a shift',
  'pos.team.manage': 'Add, edit and remove POS team members, reset their PINs',
  'pos.devices.manage': 'Sign out POS devices and manage registers',
  'pos.reports.view': 'View POS reports and the POS audit log',
  'pos.settings.manage': 'Change POS settings (tax, receipt text, returns rules)',
  'customers.export': 'Export customers',
  'customers.edit': 'Create & edit customers',
  'analytics.view': 'View analytics & reports',
  'marketing.manage': 'Manage marketing campaigns',
  'discounts.manage': 'Manage coupons & discounts',
  'content.menus.manage': 'Manage menus, metafields & metaobjects',
  'content.metaobjects.manage': 'Manage metafields & metaobjects',
  'files.manage': 'Manage files',
  'onlinestore.themes.manage': 'Manage themes',
  'onlinestore.content.manage': 'Manage pages, blog & policies',
  'settings.billing.view': 'View billing and receive billing emails',
  'settings.billing.manage': 'Manage plan & billing',
  'settings.general.manage': 'Manage general store settings',
  'settings.taxes.manage': 'Manage tax settings',
  'settings.shipping.manage': 'Manage shipping',
  'settings.locations.manage': 'Manage locations',
  'settings.domains.manage': 'Manage domains',
  'settings.pixels.manage': 'Manage tracking pixels',
  'settings.payments.manage': 'Manage checkout payment providers',
  'finance.payouts.view': 'View payouts & transactions',
  'finance.payments.manage': 'Manage Stripe payout account',
  'finance.tax_documents.manage': 'Generate tax reports',
  'messaging.view': 'View customer messages',
  'messaging.manage': 'Reply to & manage customer messages',
  'loyalty.view': 'View loyalty program & members',
  'loyalty.manage': 'Manage loyalty program & rewards',
  'loyalty.points.award': 'Manually award loyalty points',
  'seo.view': 'View SEO data & audits',
  'seo.manage': 'Manage SEO settings',
  'staff.manage': 'Manage staff & roles',
};

/** The area a permission belongs to (first segment of its key) -> the heading owners see. Order = display order. */
export const PERMISSION_AREAS: { title: string; prefixes: string[] }[] = [
  { title: 'Dashboard & analytics', prefixes: ['home', 'analytics'] },
  { title: 'Orders', prefixes: ['orders', 'draft_orders'] },
  { title: 'Products', prefixes: ['products'] },
  { title: 'Collections & categories', prefixes: ['collections', 'categories'] },
  { title: 'Inventory & purchasing', prefixes: ['inventory', 'purchase_orders'] },
  { title: 'Customers, reviews & messages', prefixes: ['customers', 'reviews', 'messaging', 'loyalty'] },
  { title: 'Marketing, gift cards & growth', prefixes: ['marketing', 'discounts', 'giftcards', 'seo'] },
  { title: 'Appointments', prefixes: ['bookings'] },
  { title: 'Digital commerce', prefixes: ['digital', 'members', 'courses', 'licenses'] },
  { title: 'Wholesale (B2B)', prefixes: ['b2b'] },
  { title: 'Fulfilment services', prefixes: ['fulfillment'] },
  { title: 'Product subscriptions', prefixes: ['product_subscriptions'] },
  { title: 'Checkout rules', prefixes: ['checkout_rules'] },
  { title: 'A/B experiments', prefixes: ['experiments'] },
  { title: 'Apps', prefixes: ['apps'] },
  { title: 'Point of sale (POS)', prefixes: ['pos'] },
  { title: 'Customer credit (khata)', prefixes: ['khata'] },
  { title: 'Accounting', prefixes: ['accounting'] },
  { title: 'Online store', prefixes: ['onlinestore', 'content', 'files'] },
  { title: 'Finance', prefixes: ['finance'] },
  { title: 'Settings, activity & team', prefixes: ['settings', 'activity_log', 'staff', 'store_moves'] },
];

/** Groups a permission list by area (only known permissions; anything unmatched lands in "Other"). */
export function groupPermissions(perms: readonly string[]): { title: string; items: StaffPermission[] }[] {
  const known = perms.filter((p): p is StaffPermission => p in PERMISSION_LABELS);
  const used = new Set<string>();
  const groups = PERMISSION_AREAS.map(area => {
    const items = known.filter(p => area.prefixes.includes(p.split('.')[0]));
    items.forEach(p => used.add(p));
    return { title: area.title, items };
  }).filter(g => g.items.length > 0);
  const rest = known.filter(p => !used.has(p));
  if (rest.length > 0) groups.push({ title: 'Other', items: rest });
  return groups;
}


// ── Roles (Shopify-parity: a named, reusable permission bundle) ──────────

export interface Role {
  _id: string;
  storeId: string;
  name: string;
  description: string | null;
  permissions: StaffPermission[];
  isPreset: boolean;
}

export function apiListRoles(storeId: string) {
  return client.get<never, ApiResponse<Role[]>>(ENDPOINTS.STAFF.LIST_ROLES(storeId));
}

export function apiCreateRole(storeId: string, payload: { name: string; description?: string; permissions: StaffPermission[] }) {
  return client.post<never, ApiResponse<Role>>(ENDPOINTS.STAFF.CREATE_ROLE(storeId), payload);
}

export function apiUpdateRole(storeId: string, roleId: string, payload: { name?: string; description?: string; permissions?: StaffPermission[] }) {
  return client.patch<never, ApiResponse<Role>>(ENDPOINTS.STAFF.UPDATE_ROLE(storeId, roleId), payload);
}

export function apiDeleteRole(storeId: string, roleId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.STAFF.DELETE_ROLE(storeId, roleId));
}

// ── Staff ──────────────────────────────────────────────────────────────

export interface StaffMember {
  _id: string;
  storeId: string;
  sellerId: string;
  name: string;
  email: string;
  role: 'manager' | 'staff';
  roleId: string | null;
  locationId: string | null;
  status: 'active' | 'inactive';
  /** Null until this staff member accepts their invite and sets their own
   *  password — see `apiResendStaffInvite`/the "Accept Invite" page. */
  inviteAcceptedAt: string | null;
  /** When the latest invite email was sent, and when its link stops working. */
  inviteSentAt?: string | null;
  inviteTokenExpiresAt?: string | null;
  createdAt: string;
}

/** Result of inviting / re-inviting: whether the email actually left our
 *  server, plus (owner/admin only) the invite link to share by hand. */
export interface StaffInviteResult { emailSent: boolean; inviteUrl?: string }

// No `password` field — the seller never sets a staff member's password
// (see StaffAcceptInvitePage.tsx / apiAcceptStaffInvite).
export interface CreateStaffPayload {
  name: string;
  email: string;
  role?: 'manager' | 'staff';
  roleId?: string;
  locationId?: string;
}

export interface UpdateStaffPayload {
  name?: string;
  role?: 'manager' | 'staff';
  roleId?: string;
  locationId?: string | null;
  status?: 'active' | 'inactive';
}

export type StaffSession = { accessToken: string; twoFactorSetupRequired?: boolean; twoFactor?: { usedRecoveryCode: boolean; recoveryCodesLeft: number }; staff: { id: string; name: string; email: string; role: string; permissions: string[]; storeId: string } };
export type StaffLoginResult = StaffSession | { twoFactorRequired: true; challengeToken: string };

export function apiStaffTwoFactorVerify(challengeToken: string, code: string) {
  return client.post<never, ApiResponse<StaffSession>>(ENDPOINTS.MEMBER_TWO_FACTOR.STAFF_VERIFY_LOGIN, { challengeToken, code });
}

export function apiStaffLogin(storeId: string, email: string, password: string) {
  return client.post<never, ApiResponse<StaffLoginResult>>(
    ENDPOINTS.STAFF.LOGIN(storeId),
    { email, password },
  );
}

export function apiListStaff(storeId: string) {
  return client.get<never, ApiResponse<StaffMember[]>>(ENDPOINTS.STAFF.LIST(storeId));
}

export function apiCreateStaff(storeId: string, payload: CreateStaffPayload) {
  return client.post<never, ApiResponse<StaffMember> & StaffInviteResult>(ENDPOINTS.STAFF.CREATE(storeId), payload);
}

export function apiUpdateStaff(storeId: string, staffId: string, payload: UpdateStaffPayload) {
  return client.patch<never, ApiResponse<StaffMember>>(ENDPOINTS.STAFF.UPDATE(storeId, staffId), payload);
}

export function apiDeactivateStaff(storeId: string, staffId: string) {
  return client.patch<never, ApiResponse<StaffMember>>(ENDPOINTS.STAFF.DEACTIVATE(storeId, staffId), {});
}

export function apiDeleteStaff(storeId: string, staffId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.STAFF.DELETE(storeId, staffId));
}

/** Re-activates a deactivated staff member (takes a plan seat again). */
export function apiReactivateStaff(storeId: string, staffId: string) {
  return client.patch<never, ApiResponse<StaffMember>>(ENDPOINTS.STAFF.UPDATE(storeId, staffId), { status: 'active' });
}

// ── The signed-in staff member's own account ─────────────────────────────

/** Only the fields you pass are changed; '' clears phone / photo. */
export function apiUpdateOwnStaffProfile(payload: { name?: string; phone?: string; profileImage?: string }) {
  return client.patch<never, ApiResponse<null>>(ENDPOINTS.STAFF.ME(), payload);
}

/** Returns a fresh access token — the old one is revoked by the password change. */
export function apiChangeOwnStaffPassword(currentPassword: string, newPassword: string) {
  return client.put<never, ApiResponse<{ accessToken: string }>>(ENDPOINTS.STAFF.ME_PASSWORD(), { currentPassword, newPassword });
}

export function apiStaffForgotPassword(storeId: string, email: string) {
  return client.post<never, ApiResponse<null>>(ENDPOINTS.STAFF.FORGOT_PASSWORD(storeId), { email });
}

export function apiStaffResetPassword(token: string, password: string) {
  return client.post<never, ApiResponse<{ storeId: string }>>(ENDPOINTS.STAFF.RESET_PASSWORD(token), { password });
}

export function apiResendStaffInvite(storeId: string, staffId: string) {
  return client.post<never, ApiResponse<null> & StaffInviteResult>(ENDPOINTS.STAFF.RESEND_INVITE(storeId, staffId), {});
}

// ── Invite acceptance (public — no seller/staff session yet) ─────────────

export interface StaffInviteInfo {
  name: string;
  email: string;
  storeId: string;
  storeName: string | null;
}

export function apiGetStaffInvite(token: string) {
  return client.get<never, ApiResponse<StaffInviteInfo>>(ENDPOINTS.STAFF.GET_INVITE(token));
}

export function apiAcceptStaffInvite(token: string, password: string) {
  return client.post<never, ApiResponse<{ storeId: string }>>(ENDPOINTS.STAFF.ACCEPT_INVITE(token), { password });
}

// ── Approvals queue ─────────────────────────────────────────────────────

export interface ApprovalRequestItem {
  _id: string;
  storeId: string;
  type: 'stock_adjustment';
  payload: Record<string, unknown>;
  summary: string;
  requestedBy: string;
  requestedByName: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewedByName: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export function apiListApprovals(storeId: string, status?: string) {
  return client.get<never, ApiResponse<ApprovalRequestItem[]>>(ENDPOINTS.INVENTORY.LIST_APPROVALS(storeId), { params: status ? { status } : undefined });
}

export function apiApproveRequest(storeId: string, approvalId: string) {
  return client.post<never, ApiResponse<{ approval: ApprovalRequestItem; result: unknown }>>(ENDPOINTS.INVENTORY.APPROVE_REQUEST(storeId, approvalId), {});
}

export function apiRejectRequest(storeId: string, approvalId: string, reason?: string) {
  return client.post<never, ApiResponse<ApprovalRequestItem>>(ENDPOINTS.INVENTORY.REJECT_REQUEST(storeId, approvalId), { reason });
}

// ── Bins ─────────────────────────────────────────────────────────────────

export interface Bin {
  _id: string;
  storeId: string;
  locationId: string;
  code: string;
  zone: string | null;
  aisle: string | null;
  shelf: string | null;
}

export function apiListBins(storeId: string, locationId: string) {
  return client.get<never, ApiResponse<Bin[]>>(ENDPOINTS.INVENTORY.LIST_BINS(storeId, locationId));
}

export function apiCreateBin(storeId: string, locationId: string, body: { code: string; zone?: string; aisle?: string; shelf?: string }) {
  return client.post<never, ApiResponse<Bin>>(ENDPOINTS.INVENTORY.CREATE_BIN(storeId, locationId), body);
}

export function apiDeleteBin(storeId: string, binId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.INVENTORY.DELETE_BIN(storeId, binId));
}
