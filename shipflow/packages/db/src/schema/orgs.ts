import {pgTable, text, timestamp, integer, pgEnum, uniqueIndex} from 'drizzle-orm/pg-core';
import {createId} from '../utils/id';
import {users} from './auth';

export const planEnum = pgEnum('plan', ['free', 'pro', 'scale']);
export const memberRoleEnum = pgEnum('member_role', ['owner', 'admin', 'member']);

export const organizations = pgTable('organizations', {
  id: text('id').primaryKey().$defaultFn(createId),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  plan: planEnum('plan').notNull().default('free'),
  aiReviewCreditsRemaining: integer('ai_review_credits_remaining').notNull().default(20),
  repoLimit: integer('repo_limit').notNull().default(1),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const organizationMembers = pgTable(
  'organization_members',
  {
    id: text('id').primaryKey().$defaultFn(createId),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, {onDelete: 'cascade'}),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    role: memberRoleEnum('role').notNull().default('member'),
    createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  },
  table => ({
    orgUserUnique: uniqueIndex('org_member_org_user_unique').on(table.organizationId, table.userId),
  }),
);
