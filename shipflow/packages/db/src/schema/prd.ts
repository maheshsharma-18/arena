import {pgTable, text, timestamp, integer, pgEnum, jsonb} from 'drizzle-orm/pg-core';
import {createId} from '../utils/id';
import {featureRequests, projects} from './projects';

export const prdStatusEnum = pgEnum('prd_status', ['draft', 'approved']);

export const prds = pgTable('prds', {
  id: text('id').primaryKey().$defaultFn(createId),
  featureRequestId: text('feature_request_id')
    .notNull()
    .references(() => featureRequests.id, {onDelete: 'cascade'}),
  problemStatement: text('problem_statement').notNull(),
  goals: jsonb('goals').$type<string[]>().notNull().default([]),
  nonGoals: jsonb('non_goals').$type<string[]>().notNull().default([]),
  userStories: jsonb('user_stories').$type<string[]>().notNull().default([]),
  acceptanceCriteria: jsonb('acceptance_criteria').$type<string[]>().notNull().default([]),
  edgeCases: jsonb('edge_cases').$type<string[]>().notNull().default([]),
  successMetrics: jsonb('success_metrics').$type<string[]>().notNull().default([]),
  version: integer('version').notNull().default(1),
  status: prdStatusEnum('status').notNull().default('draft'),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});

export const taskStatusEnum = pgEnum('task_status', ['todo', 'in_progress', 'in_review', 'done']);

export const tasks = pgTable('tasks', {
  id: text('id').primaryKey().$defaultFn(createId),
  prdId: text('prd_id')
    .notNull()
    .references(() => prds.id, {onDelete: 'cascade'}),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, {onDelete: 'cascade'}),
  title: text('title').notNull(),
  description: text('description'),
  status: taskStatusEnum('status').notNull().default('todo'),
  assigneeId: text('assignee_id'),
  order: integer('order').notNull().default(0),
  createdAt: timestamp('created_at', {mode: 'date'}).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', {mode: 'date'}).notNull().defaultNow(),
});
