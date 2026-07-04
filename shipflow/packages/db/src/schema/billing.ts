import {pgTable, text, timestamp, integer, pgEnum} from 'drizzle-orm/pg-core';
import {createId} from '../utils/id';
import {organizations, planEnum} from './orgs';
import {featureRequests} from './projects';

export const releaseStatusEnum = pgEnum('release_status', ['pending', 'approved', 'rejected', 'shipped']);

export const releases = pgTable('releases', {
  id: text('id').primaryKey().$defaultFn(createId),
  featureRequestId: text('feature_request_id')
    .notNull()
    .references(() => featureRequests.id, {onDelete: 'cascade'}),
  approvedBy: text('approved_by'),
  approvedAt: timestamp('approved_at', {mode: 'date'}),
  status: releaseStatusEnum('status').notNull().default('pending'),
  notes: text('notes'),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
});

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'created',
  'active',
  'past_due',
  'cancelled',
  'expired',
]);

export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey().$defaultFn(createId),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, {onDelete: 'cascade'}),
  razorpayCustomerId: text('razorpay_customer_id'),
  razorpaySubscriptionId: text('razorpay_subscription_id'),
  plan: planEnum('plan').notNull().default('free'),
  status: subscriptionStatusEnum('status').notNull().default('created'),
  currentPeriodEnd: timestamp('current_period_end', {mode: 'date'}),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const invoiceStatusEnum = pgEnum('invoice_status', ['paid', 'pending', 'failed']);

export const invoices = pgTable('invoices', {
  id: text('id').primaryKey().$defaultFn(createId),
  subscriptionId: text('subscription_id')
    .notNull()
    .references(() => subscriptions.id, {onDelete: 'cascade'}),
  razorpayInvoiceId: text('razorpay_invoice_id').notNull(),
  amount: integer('amount').notNull(), // paise
  currency: text('currency').notNull().default('INR'),
  status: invoiceStatusEnum('status').notNull().default('pending'),
  issuedAt: timestamp('issued_at', {mode: 'date'}).notNull().defaultNow(),
});
