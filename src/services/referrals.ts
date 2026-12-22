// Referrals — GET /consumer/referrals/me + POST /consumer/referrals/redeem.
import { request } from './api';

export type Referral = {
  code: string | null;
  shareLink: string | null;
  /** Friends who applied my code. */
  referredCount: number;
  /** Of those, how many have not had their first order closed yet (nothing paid until then). */
  pendingCount: number;
  pointsEarned: number;
  redeemed: boolean;
  /** My own redemption of someone's code: pending until my first order closes. */
  redemptionStatus: 'pending' | 'rewarded' | 'rejected' | null;
  refereePointsEarned: number;
};

/** Applying a code only links the pair; points are paid when the friend's first order closes. */
export type RedeemReferralResult = {
  referrerName: string;
  refereePointsOnFirstOrder: number;
};

export const getReferral = () => request<Referral>('/consumer/referrals/me');

/** Redeem a friend's code. Errors: referral_code_invalid / referral_self / referral_already_used. */
export const redeemReferral = (code: string) =>
  request<RedeemReferralResult>('/consumer/referrals/redeem', { method: 'POST', body: { code } });
