import {pgTable, text, timestamp, pgEnum} from 'drizzle-orm/pg-core';
import {createId} from '../utils/id';
import {organizations} from './orgs';

export const projects = pgTable('projects', {
  id: text('id').primaryKey().$defaultFn(createId),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, {onDelete: 'cascade'}),
  name: text('name').notNull(),
  description: text('description'),
  defaultRepositoryId: text('default_repository_id'),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const featureRequestSourceEnum = pgEnum('feature_request_source', [
  'chat',
  'email',
  'ticket',
  'call',
  'manual',
]);

export const featureRequestStatusEnum = pgEnum('feature_request_status', [
  'clarifying',
  'prd_ready',
  'planning',
  'in_dev',
  'in_review',
  'fix_needed',
  'approved',
  'shipped',
  'rejected',
]);

export const featureRequests = pgTable('feature_requests', {
  id: text('id').primaryKey().$defaultFn(createId),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, {onDelete: 'cascade'}),
  source: featureRequestSourceEnum('source').notNull().default('chat'),
  title: text('title').notNull(),
  rawInput: text('raw_input').notNull(),
  status: featureRequestStatusEnum('status').notNull().default('clarifying'),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const chatRoleEnum = pgEnum('chat_role', ['user', 'assistant', 'system', 'tool']);

export const chatMessages = pgTable('chat_messages', {
  id: text('id').primaryKey().$defaultFn(createId),
  featureRequestId: text('feature_request_id')
    .notNull()
    .references(() => featureRequests.id, {onDelete: 'cascade'}),
  role: chatRoleEnum('role').notNull(),
  content: text('content').notNull(),
  toolCalls: text('tool_calls'), // JSON-serialized tool call metadata
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
});
