import {getRazorpay} from './client';
import {PLANS, type PlanId} from '@shipflow/config';

/** Creates a Razorpay Order for a plan upgrade (one-time first charge; recurring handled by Subscriptions API in production). */
export async function createPlanOrder(organizationId: string, planId: PlanId) {
  const plan = PLANS[planId];
  if (plan.priceInPaiseMonthly === 0) {
    throw new Error('Cannot create a checkout order for the free plan.');
  }
  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: plan.priceInPaiseMonthly,
    currency: plan.currency,
    receipt: `org_${organizationId}_${planId}_${Date.now()}`,
    notes: {organizationId, planId},
  });
  return order;
}
