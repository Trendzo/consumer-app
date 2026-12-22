// Loyalty — GET /consumer/loyalty (points balance + ledger). requireAuth('consumer').
import { request } from './api';

export type LoyaltyTxn = {
  id: string;
  kind: 'earn' | 'redeem' | 'refund_credit' | 'adjustment' | 'bonus' | string;
  points: number; // signed
  balanceAfterPoints: number;
  refOrderId: string | null;
  note: string | null;
  at: string;
};

export type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export type Loyalty = {
  balancePoints: number;
  tier: LoyaltyTier;
  lifetimeEarnedPoints: number;
  nextTier: LoyaltyTier | null;
  pointsToNextTier: number;
  total: number;
  transactions: LoyaltyTxn[];
};

export const getLoyalty = (opts?: { limit?: number; offset?: number }) => {
  const q = new URLSearchParams();
  if (opts?.limit != null) q.set('limit', String(opts.limit));
  if (opts?.offset != null) q.set('offset', String(opts.offset));
  const qs = q.toString();
  return request<Loyalty>(`/consumer/loyalty${qs ? `?${qs}` : ''}`);
};

// ── Engagement rewards (the server pays; the app only asks and shows) ──

export type DailyRewardState = {
  today: string;
  claimedToday: boolean;
  /** Consecutive days claimed, counting today once claimed. 0 when the streak is broken. */
  streak: number;
  /** Points by streak day (index 0 = day 1); the cycle repeats after the last entry. */
  table: number[];
  /** The 1-based day in the cycle the next claim lands on, and what it pays. */
  nextDay: number;
  nextPoints: number;
};

export type DailyClaimResult = { claimedNow: boolean; streak: number; pointsGranted: number; points: number };

export const getDailyReward = () => request<DailyRewardState>('/consumer/loyalty/daily');
export const claimDailyReward = () => request<DailyClaimResult>('/consumer/loyalty/daily/claim', { method: 'POST' });

/** First style-quiz completion. Pays once; later calls say `alreadyClaimed`. */
export const completeStyleQuiz = () =>
  request<{ pointsGranted: number; alreadyClaimed: boolean }>('/consumer/loyalty/quiz/complete', { method: 'POST' });
