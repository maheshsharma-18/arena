export type PlanId = 'free' | 'pro' | 'scale';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceInPaiseMonthly: number; // Razorpay uses the smallest currency unit (paise)
  currency: 'INR';
  repoLimit: number | null; // null = unlimited
  aiReviewCreditsPerMonth: number | null;
  seatLimit: number | null;
  features: string[];
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    priceInPaiseMonthly: 0,
    currency: 'INR',
    repoLimit: 1,
    aiReviewCreditsPerMonth: 20,
    seatLimit: 3,
    features: ['1 repository', '20 AI review credits / month', 'Up to 3 seats', 'Community support'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceInPaiseMonthly: 199900,
    currency: 'INR',
    repoLimit: 5,
    aiReviewCreditsPerMonth: 300,
    seatLimit: 10,
    features: ['5 repositories', '300 AI review credits / month', 'Up to 10 seats', 'Priority review queue'],
  },
  scale: {
    id: 'scale',
    name: 'Scale',
    priceInPaiseMonthly: 799900,
    currency: 'INR',
    repoLimit: null,
    aiReviewCreditsPerMonth: null,
    seatLimit: null,
    features: ['Unlimited repositories', 'Unlimited AI review credits', 'Unlimited seats', 'Dedicated review concurrency', 'SSO-ready'],
  },
};

export const PLAN_ORDER: PlanId[] = ['free', 'pro', 'scale'];
