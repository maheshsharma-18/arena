import {z} from 'zod';
import {router, orgProcedure, adminProcedure} from '../trpc';
import {db, organizations, subscriptions, invoices} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {PLANS, PLAN_ORDER} from '@shipflow/config';
import {createPlanOrder} from '@shipflow/billing';

export const billingRouter = router({
  getPlans: orgProcedure.query(() => PLAN_ORDER.map(id => PLANS[id])),

  getUsage: orgProcedure.query(async ({ctx}) => {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, ctx.organizationId));
    return org
      ? {
          plan: org.plan,
          aiReviewCreditsRemaining: org.aiReviewCreditsRemaining,
          repoLimit: org.repoLimit,
          planDefinition: PLANS[org.plan],
        }
      : null;
  }),

  getInvoices: orgProcedure.query(async ({ctx}) => {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.organizationId, ctx.organizationId));
    if (!sub) return [];
    return db.select().from(invoices).where(eq(invoices.subscriptionId, sub.id));
  }),

  createCheckout: adminProcedure
    .input(z.object({planId: z.enum(['pro', 'scale'])}))
    .mutation(async ({ctx, input}) => {
      const order = await createPlanOrder(ctx.organizationId, input.planId);
      return {orderId: order.id, amount: order.amount, currency: order.currency};
    }),
});
