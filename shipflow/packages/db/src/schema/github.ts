import {pgTable, text, timestamp, integer, pgEnum, jsonb} from 'drizzle-orm/pg-core';
import {createId} from '../utils/id';
import {organizations} from './orgs';
import {projects, featureRequests} from './projects';

export const repositories = pgTable('repositories', {
  id: text('id').primaryKey().$defaultFn(createId),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, {onDelete: 'cascade'}),
  projectId: text('project_id').references(() => projects.id, {onDelete: 'set null'}),
  githubInstallationId: text('github_installation_id').notNull(),
  owner: text('owner').notNull(),
  name: text('name').notNull(),
  defaultBranch: text('default_branch').notNull().default('main'),
  metadata: jsonb('metadata'), // AI-generated repo analysis summary
  connectedAt: timestamp('connected_at', {mode: 'date'}).notNull().defaultNow(),
});

export const pullRequestStatusEnum = pgEnum('pull_request_status', ['open', 'merged', 'closed']);

export const pullRequests = pgTable('pull_requests', {
  id: text('id').primaryKey().$defaultFn(createId),
  repositoryId: text('repository_id')
    .notNull()
    .references(() => repositories.id, {onDelete: 'cascade'}),
  featureRequestId: text('feature_request_id').references(() => featureRequests.id, {onDelete: 'set null'}),
  number: integer('number').notNull(),
  title: text('title').notNull(),
  htmlUrl: text('html_url').notNull(),
  headSha: text('head_sha').notNull(),
  baseSha: text('base_sha').notNull(),
  status: pullRequestStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const reviewTriggerEnum = pgEnum('review_trigger', ['initial', 're_review']);
export const reviewRunStatusEnum = pgEnum('review_run_status', ['queued', 'running', 'completed', 'failed']);
export const reviewVerdictEnum = pgEnum('review_verdict', ['ready', 'changes_requested']);

export const reviewRuns = pgTable('review_runs', {
  id: text('id').primaryKey().$defaultFn(createId),
  pullRequestId: text('pull_request_id')
    .notNull()
    .references(() => pullRequests.id, {onDelete: 'cascade'}),
  trigger: reviewTriggerEnum('trigger').notNull().default('initial'),
  status: reviewRunStatusEnum('status').notNull().default('queued'),
  summary: text('summary'),
  verdict: reviewVerdictEnum('verdict'),
  model: text('model'),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  completedAt: timestamp('completed_at', {mode: 'date'}),
});

export const reviewSeverityEnum = pgEnum('review_severity', ['blocking', 'non_blocking']);
export const reviewCategoryEnum = pgEnum('review_category', [
  'prd_gap',
  'security',
  'performance',
  'quality',
  'edge_case',
]);

export const reviewIssues = pgTable('review_issues', {
  id: text('id').primaryKey().$defaultFn(createId),
  reviewRunId: text('review_run_id')
    .notNull()
    .references(() => reviewRuns.id, {onDelete: 'cascade'}),
  severity: reviewSeverityEnum('severity').notNull(),
  category: reviewCategoryEnum('category').notNull(),
  filePath: text('file_path'),
  line: integer('line'),
  title: text('title').notNull(),
  explanation: text('explanation').notNull(),
  suggestedFix: text('suggested_fix'),
  resolvedAt: timestamp('resolved_at', {mode: 'date'}),
});

export const webhookSourceEnum = pgEnum('webhook_source', ['github', 'razorpay']);

export const webhookEvents = pgTable('webhook_events', {
  id: text('id').primaryKey().$defaultFn(createId),
  source: webhookSourceEnum('source').notNull(),
  eventType: text('event_type').notNull(),
  payload: jsonb('payload').notNull(),
  processedAt: timestamp('processed_at', {mode: 'date'}),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
});
