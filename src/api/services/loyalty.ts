import client from '../client';
import { ENDPOINTS } from '../endpoints';

export interface LoyaltyTier { name: string; minPoints: number; benefits: string[]; pointsMultiplier?: number; entryBonusPoints?: number }

export interface LoyaltyProgram {
  _id: string;
  storeId: string;
  isEnabled: boolean;
  pointsPerDollar: number;
  pointsPerReview: number;
  pointsPerReferral: number;
  pointsPerSignup?: number;
  referralFriendDiscount?: number;
  referralFriendDiscountType?: 'fixed_discount' | 'percentage_discount';
  showRewardsButton?: boolean;
  rewardsButtonPosition?: 'left' | 'right';
  socialFollowPoints?: number;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  birthdayBonusPoints: number;
  pointsExpiryMonths: number | null;
  tiers: LoyaltyTier[];
}

export interface LoyaltyOverview {
  programEnabled: boolean;
  programMembers: number;
  pointsIssuedLast30Days: number;
  pointsRedeemedTotal: number;
  revenueFromMembersLast30Days: number;
  memberDistribution: { tier: string; members: number; percent: number }[];
  pointsActivityLast30Days: Record<string, number>;
}

export interface LoyaltyMember {
  _id: string;
  userId: string;
  pointsBalance: number;
  lifetimePoints: number;
  currentTier: string | null;
  lastActivityAt: string;
  user: { name: string; email: string } | null;
}

export type LoyaltyTransactionType = 'purchase' | 'review' | 'referral' | 'birthday' | 'redeem' | 'expire' | 'adjustment';

export interface LoyaltyTransaction {
  _id: string;
  type: LoyaltyTransactionType;
  points: number;
  balanceAfter: number;
  description: string | null;
  orderId: string | null;
  createdAt: string;
}

export type RewardType = 'fixed_discount' | 'percentage_discount' | 'free_shipping' | 'free_product' | 'store_credit' | 'incremental_discount';

/** An unused reward code of the signed-in customer. */
export interface MyVoucher { code: string; type: RewardType; value: number | null; name: string; expiresAt: string }

export interface Reward {
  _id: string;
  storeId: string;
  name: string;
  description: string | null;
  pointsCost: number;
  type: RewardType;
  discountValue: number | null;
  productId: string | null;
  stockLimit: number | null;
  redeemedCount: number;
  isActive: boolean;
}

export interface CreateRewardPayload {
  name: string;
  description?: string;
  pointsCost: number;
  type: RewardType;
  discountValue?: number;
  productId?: string;
  stockLimit?: number;
}

export type UpdateRewardPayload = Partial<CreateRewardPayload> & { isActive?: boolean };

export interface EarningRules {
  pointsPerDollar?: number;
  pointsPerReview?: number;
  pointsPerReferral?: number;
  pointsPerSignup?: number;
  referralFriendDiscount?: number;
  referralFriendDiscountType?: 'fixed_discount' | 'percentage_discount';
  showRewardsButton?: boolean;
  rewardsButtonPosition?: 'left' | 'right';
  socialFollowPoints?: number;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  birthdayBonusPoints?: number;
}

export type VoucherStatus = 'active' | 'used' | 'expired' | 'cancelled';

export interface RewardVoucher {
  _id: string;
  storeId: string;
  userId: string;
  rewardId: string;
  code: string;
  type: RewardType;
  discountValue: number | null;
  productId: string | null;
  status: VoucherStatus;
  /** True when `status` is still `'active'` in the DB but `expiresAt` has already passed — nothing has redeemed/rejected it yet to flip the stored status. */
  isExpired: boolean;
  checkoutId: string | null;
  orderId: string | null;
  usedAt: string | null;
  expiresAt: string;
  createdAt: string;
  reward: { _id: string; name: string } | null;
  user: { name: string; email: string } | null;
}

interface ApiResponse<T> { success: boolean; message?: string; data: T }
interface PaginatedMembers { pagination: { page: number; limit: number; total: number; totalPages: number }; members: LoyaltyMember[] }
interface PaginatedTransactions { pagination: { page: number; limit: number; total: number; totalPages: number }; transactions: LoyaltyTransaction[] }
interface PaginatedVouchers { pagination: { page: number; limit: number; total: number; totalPages: number }; vouchers: RewardVoucher[] }

/** GET /api/loyalty/:storeId/overview */
export function apiGetLoyaltyOverview(storeId: string) {
  return client.get<never, ApiResponse<LoyaltyOverview>>(ENDPOINTS.LOYALTY.OVERVIEW(storeId));
}

/** GET /api/loyalty/:storeId/program */
export function apiGetLoyaltyProgram(storeId: string) {
  return client.get<never, ApiResponse<LoyaltyProgram>>(ENDPOINTS.LOYALTY.PROGRAM(storeId));
}

/** PATCH /api/loyalty/:storeId/program */
export function apiUpdateLoyaltyProgram(storeId: string, payload: { isEnabled?: boolean; pointsExpiryMonths?: number | null }) {
  return client.patch<never, ApiResponse<LoyaltyProgram>>(ENDPOINTS.LOYALTY.PROGRAM(storeId), payload);
}

/** PATCH /api/loyalty/:storeId/earning-rules */
export function apiUpdateEarningRules(storeId: string, payload: EarningRules) {
  return client.patch<never, ApiResponse<LoyaltyProgram>>(ENDPOINTS.LOYALTY.EARNING_RULES(storeId), payload);
}

/** PUT /api/loyalty/:storeId/tiers */
export function apiUpdateTiers(storeId: string, tiers: LoyaltyTier[]) {
  return client.put<never, ApiResponse<LoyaltyProgram>>(ENDPOINTS.LOYALTY.TIERS(storeId), { tiers });
}

/** GET /api/loyalty/:storeId/members */
export function apiGetLoyaltyMembers(storeId: string, page = 1, limit = 20) {
  return client.get<never, ApiResponse<PaginatedMembers>>(`${ENDPOINTS.LOYALTY.MEMBERS(storeId)}?page=${page}&limit=${limit}`);
}

/** GET /api/loyalty/:storeId/members/:memberId/transactions */
export function apiGetMemberTransactions(storeId: string, memberId: string, page = 1, limit = 20) {
  return client.get<never, ApiResponse<PaginatedTransactions>>(`${ENDPOINTS.LOYALTY.MEMBER_TRANSACTIONS(storeId, memberId)}?page=${page}&limit=${limit}`);
}

/** POST /api/loyalty/:storeId/members/:memberId/award */
export function apiAwardPoints(storeId: string, memberId: string, payload: { points: number; type: 'referral' | 'birthday' | 'adjustment'; description: string }) {
  return client.post<never, ApiResponse<LoyaltyTransaction>>(ENDPOINTS.LOYALTY.AWARD_POINTS(storeId, memberId), payload);
}

/** POST /api/loyalty/:storeId/rewards */
export function apiCreateReward(storeId: string, payload: CreateRewardPayload) {
  return client.post<never, ApiResponse<Reward>>(ENDPOINTS.LOYALTY.REWARDS.CREATE(storeId), payload);
}

/** GET /api/loyalty/:storeId/rewards — public, active-only */
export function apiGetRewards(storeId: string) {
  return client.get<never, ApiResponse<Reward[]>>(ENDPOINTS.LOYALTY.REWARDS.LIST(storeId));
}

/** GET /api/loyalty/:storeId/rewards/manage — seller-only, includes inactive rewards */
export function apiGetRewardsForManagement(storeId: string) {
  return client.get<never, ApiResponse<Reward[]>>(ENDPOINTS.LOYALTY.REWARDS.MANAGE(storeId));
}

/** PATCH /api/loyalty/:storeId/rewards/:rewardId */
export function apiUpdateReward(storeId: string, rewardId: string, payload: UpdateRewardPayload) {
  return client.patch<never, ApiResponse<Reward>>(ENDPOINTS.LOYALTY.REWARDS.UPDATE(storeId, rewardId), payload);
}

/** DELETE /api/loyalty/:storeId/rewards/:rewardId */
export function apiDeleteReward(storeId: string, rewardId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.LOYALTY.REWARDS.DELETE(storeId, rewardId));
}

/** GET /api/loyalty/:storeId/vouchers — seller-only, every RewardVoucher issued for this store's rewards */
export function apiGetLoyaltyVouchers(storeId: string, page = 1, limit = 20, status?: VoucherStatus) {
  const statusParam = status ? `&status=${status}` : '';
  return client.get<never, ApiResponse<PaginatedVouchers>>(`${ENDPOINTS.LOYALTY.VOUCHERS(storeId)}?page=${page}&limit=${limit}${statusParam}`);
}

// ── Buyer-facing ──────────────────────────────────────────────────────────────

export interface LoyaltyBalance {
  pointsBalance: number;
  lifetimePoints: number;
  currentTier: string | null;
  nextTier: { name: string; pointsNeeded: number } | null;
  programEnabled?: boolean;
  tiers?: LoyaltyTier[];
  referral?: { points: number; friendDiscount: number; friendDiscountType: 'fixed_discount' | 'percentage_discount'; code: string | null; friendsJoined: number } | null;
  social?: { points: number; links: Partial<Record<SocialNetwork, string>>; claimed: string[] } | null;
  /** 'MM-DD' */
  birthday?: string | null;
  earn?: { perCurrency: number; review: number; signup: number; birthday: number };
}

/** GET /api/loyalty/:storeId/my-balance */
export function apiGetMyBalance(storeId: string) {
  return client.get<never, ApiResponse<LoyaltyBalance>>(ENDPOINTS.LOYALTY.MY_BALANCE(storeId));
}

/** POST /api/loyalty/:storeId/redeem */
export function apiRedeemReward(storeId: string, rewardId: string, steps?: number) {
  return client.post<never, ApiResponse<{
    transaction: LoyaltyTransaction;
    remainingBalance: number;
    /** Apply this at checkout (same "Promo code" field a Coupon uses) to claim the reward. Null for store credit. */
    voucherCode: string | null;
    voucherExpiresAt: string | null;
  }>>(
    ENDPOINTS.LOYALTY.REDEEM(storeId), steps && steps > 1 ? { rewardId, steps } : { rewardId },
  );
}

export function apiSetMyBirthday(storeId: string, month: number, day: number) {
  return client.put<never, ApiResponse<{ birthday: string }>>(ENDPOINTS.LOYALTY.MY_BIRTHDAY(storeId), { month, day });
}

export function apiGetMyReferralCode(storeId: string) {
  return client.post<never, ApiResponse<{ code: string }>>(ENDPOINTS.LOYALTY.MY_REFERRAL_CODE(storeId));
}

export function apiClaimReferral(storeId: string, code: string) {
  return client.post<never, ApiResponse<{ voucherCode: string | null }>>(ENDPOINTS.LOYALTY.CLAIM_REFERRAL(storeId), { code }, { toast: false });
}

export type SocialNetwork = 'instagram' | 'facebook' | 'tiktok';

export function apiClaimSocialFollow(storeId: string, network: SocialNetwork) {
  return client.post<never, ApiResponse<{ points: number }>>(ENDPOINTS.LOYALTY.SOCIAL_FOLLOW(storeId), { network }, { toast: false });
}

export interface PublicLoyalty {
  show: boolean;
  position?: 'left' | 'right';
  earn?: { perCurrency: number; review: number; signup: number; birthday: number; referral: number };
}

export function apiGetPublicLoyalty(storeId: string) {
  return client.get<never, ApiResponse<PublicLoyalty>>(ENDPOINTS.LOYALTY.PUBLIC(storeId), { toast: false });
}

export function apiCancelVoucher(storeId: string, voucherId: string) {
  return client.post<never, ApiResponse<null>>(ENDPOINTS.LOYALTY.CANCEL_VOUCHER(storeId, voucherId));
}

/** The signed-in customer's unused reward codes. */
export function apiGetMyVouchers(storeId: string) {
  return client.get<never, ApiResponse<MyVoucher[]>>(ENDPOINTS.LOYALTY.MY_VOUCHERS(storeId));
}
