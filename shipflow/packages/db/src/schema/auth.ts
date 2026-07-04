import {pgTable, text, timestamp, boolean} from 'drizzle-orm/pg-core';

/**
 * BetterAuth-managed tables. Shapes follow BetterAuth's default Drizzle
 * adapter schema (see https://www.better-auth.com/docs/adapters/drizzle).
 * Do not rename columns without regenerating the BetterAuth adapter config
 * in packages/auth/src/server.ts.
 */

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),

  // --- ShipFlow-specific profile/onboarding fields ---
  onboardingCompletedAt: timestamp('onboarding_completed_at', {mode: 'date'}),
  rolePref: text('role_pref'), // founder | eng_lead | developer | other
  teamSizePref: text('team_size_pref'), // solo | 2-10 | 11-50 | 50+
  activeOrganizationId: text('active_organization_id'),

  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, {onDelete: 'cascade'}),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', {mode: 'date'}).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, {onDelete: 'cascade'}),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(), // 'credential' | 'github'
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', {mode: 'date'}),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', {mode: 'date'}),
  scope: text('scope'),
  password: text('password'), // hashed, only for 'credential' provider
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const verifications = pgTable('verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', {mode: 'date'}).notNull(),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});
