/**
 * Local dev seed script. Creates a demo organization + project + feature
 * request + PRD + tasks so the workspace UI has something real to render
 * without needing GitHub/Razorpay/AI keys configured yet.
 *
 * Run with: pnpm --filter @shipflow/db run seed
 */
import {db} from '../client';
import {
  organizations,
  organizationMembers,
  users,
  projects,
  featureRequests,
  chatMessages,
  prds,
  tasks,
} from '../schema';
import {createId} from '../utils/id';

async function main() {
  console.log('🌱 Seeding ShipFlow demo data...');

  const userId = createId();
  await db
    .insert(users)
    .values({
      id: userId,
      name: 'Demo Founder',
      email: 'demo@shipflow.dev',
      emailVerified: true,
      onboardingCompletedAt: new Date(),
      rolePref: 'founder',
      teamSizePref: '2-10',
    })
    .onConflictDoNothing();

  const orgId = createId();
  await db.insert(organizations).values({
    id: orgId,
    name: "Demo Founder's workspace",
    slug: 'demo-workspace',
    plan: 'free',
  });

  await db.insert(organizationMembers).values({
    organizationId: orgId,
    userId,
    role: 'owner',
  });

  const projectId = createId();
  await db.insert(projects).values({
    id: projectId,
    organizationId: orgId,
    name: 'ShipFlow Demo Project',
    description: 'Seeded sample project for local development.',
  });

  const requestId = createId();
  await db.insert(featureRequests).values({
    id: requestId,
    projectId,
    source: 'chat',
    title: 'Add CSV export to the reports dashboard',
    rawInput: 'Customers keep asking to export their weekly report data as CSV so they can analyze it in Excel.',
    status: 'prd_ready',
    createdBy: userId,
  });

  await db.insert(chatMessages).values([
    {
      featureRequestId: requestId,
      role: 'user',
      content: 'Customers keep asking to export their weekly report data as CSV so they can analyze it in Excel.',
    },
    {
      featureRequestId: requestId,
      role: 'assistant',
      content:
        "Got it. A couple quick questions: 1) Should the export include all historical weeks or just the currently filtered range? 2) Any specific columns customers have asked for?",
    },
    {
      featureRequestId: requestId,
      role: 'user',
      content: 'Just the currently filtered range, and the same columns shown in the table today.',
    },
  ]);

  const prdId = createId();
  await db.insert(prds).values({
    id: prdId,
    featureRequestId: requestId,
    problemStatement:
      'Customers cannot get their report data out of ShipFlow into tools like Excel/Sheets, forcing manual copy-paste and slowing down their own downstream reporting.',
    goals: ['Let any user export the currently filtered report view as a CSV file', 'Match exactly the columns/order visible in the on-screen table'],
    nonGoals: ['PDF or Excel (.xlsx) export formats', 'Scheduled/automated recurring exports'],
    userStories: [
      'As a customer viewing a filtered report, I want to click "Export CSV" so I can analyze the data in Excel.',
    ],
    acceptanceCriteria: [
      'An "Export CSV" button is visible on the reports dashboard toolbar',
      'Clicking it downloads a .csv file matching the currently applied filters',
      'Column order and names match the on-screen table exactly',
    ],
    edgeCases: ['Empty filtered result set should still download a valid CSV with headers only', 'Very large result sets (10k+ rows) should not block the UI thread'],
    successMetrics: ['% of active orgs using CSV export within 30 days of release', 'Reduction in "how do I get my data out" support tickets'],
    status: 'approved',
  });

  await db.insert(tasks).values([
    {prdId, projectId, title: 'Add "Export CSV" button to report toolbar', status: 'todo', order: 0},
    {prdId, projectId, title: 'Implement CSV serialization matching table columns', status: 'todo', order: 1},
    {prdId, projectId, title: 'Stream large exports to avoid blocking UI', status: 'todo', order: 2},
    {prdId, projectId, title: 'Add empty-state CSV (headers only) handling', status: 'todo', order: 3},
  ]);

  console.log('✅ Seed complete.');
  console.log(`   Demo user:  demo@shipflow.dev`);
  console.log(`   Org slug:   demo-workspace`);
  process.exit(0);
}

main().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
