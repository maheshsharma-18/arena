# ShipFlow AI

An AI-assisted product delivery platform: `Feature Request → PRD → Tasks →
Code → AI Review → Fixes → Re-Review → Human Approval → Ship` — all in one
connected workflow, wearing Meta's open-source **Astryx** design system for a
completely minimalistic, solid-color UI.

Full product requirements, research, design rationale, and the build roadmap
live in **[`docs/PRD.md`](docs/PRD.md)** — read that first for the "why"
behind every decision below.

![Landing page](docs/dashboard-preview.png)

## Overview

- **Landing page**: a single prompt textbox is the hero. Press **Enter** and
  you're on `/sign-up` — no separate "search" UI bolted onto a marketing page.
- **Auth**: BetterAuth (email/password + GitHub OAuth).
- **Onboarding**: a 3-step wizard (role → team size → what you're building)
  that seeds your first organization, project, and feature request — you land
  straight in a live chat conversation with the AI intake agent.
- **Workspace**: chat-based feature intake, PRD editor, Kanban task board,
  GitHub App integration, AI code review, review history, human
  approval/release, and Razorpay-backed billing — all real, working screens.

## Tech stack

| Layer | Choice |
|---|---|
| Monorepo | Turborepo + pnpm workspaces |
| Web app | Next.js 15 (App Router, React 19) |
| API | tRPC v11 |
| Design system | Astryx (`@astryxdesign/core`, `@astryxdesign/theme-neutral`) |
| Auth | BetterAuth (email/password + GitHub OAuth) |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Billing | Razorpay |
| GitHub integration | Octokit (GitHub App) |
| AI | Vercel AI SDK (`ai`), provider-agnostic (OpenAI / Anthropic) |
| Async workflows | Inngest |
| Hosting | Vercel + Neon (Postgres) + Inngest Cloud |

## Architecture

```
apps/
  web/            Next.js 15 app — every page, all API routes
packages/
  db/             Drizzle schema (19 tables), migrations, seed script
  api/            tRPC routers + context
  auth/           BetterAuth server config + client hooks
  ui/             Astryx theme provider, brand token overrides, theme mode
  ai/             AI SDK provider factory, prompts, Zod schemas, agents
  github/         Octokit client, repo/PR helpers, webhook verification
  billing/        Razorpay client, checkout, webhook verification
  inngest/        Inngest client + all 7 async workflow functions
  config/         Shared env schema (zod), plan definitions, tsconfig base
```

See `docs/PRD.md` §6, §7, §8, §9 for the full API surface, data model, and
workflow specs, and §4 for the complete sitemap.

## Setup

### 1. Prerequisites
- Node.js 20+, [pnpm](https://pnpm.io) 9+ (`corepack enable`)
- A PostgreSQL database (local, Neon, or Supabase)

### 2. Install
```bash
pnpm install
```

### 3. Environment variables
```bash
cp .env.example .env
cp .env.example apps/web/.env.local
```
Fill in the values you need (see comments in `.env.example`). The app boots
and the UI is fully usable with **just `DATABASE_URL`** — GitHub/Razorpay/AI
features degrade gracefully with clear error messages until their keys are
added.

### 4. Database
```bash
pnpm --filter @shipflow/db run db:generate   # generate SQL migration from schema
pnpm --filter @shipflow/db run db:push       # push schema to your database
pnpm --filter @shipflow/db run seed          # optional: seed demo data
```

### 5. Run
```bash
pnpm dev            # starts apps/web on http://localhost:3000
```

### 6. Build for production
```bash
pnpm build
```

## Environment variables reference

| Variable | Required for | Notes |
|---|---|---|
| `DATABASE_URL` | Everything | Postgres connection string |
| `BETTER_AUTH_SECRET` | Auth | `openssl rand -base64 32` |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | Auth | Your app's base URL |
| `GITHUB_OAUTH_CLIENT_ID/SECRET` | GitHub login | [GitHub OAuth Apps](https://github.com/settings/developers) |
| `GITHUB_APP_ID/PRIVATE_KEY/WEBHOOK_SECRET/SLUG` | Repo integration | See "GitHub Integration Setup" below |
| `AI_PROVIDER`, `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` | AI features | Swap provider with one env var |
| `RAZORPAY_KEY_ID/SECRET/WEBHOOK_SECRET` | Billing | [Razorpay Dashboard](https://dashboard.razorpay.com/app/keys) |
| `INNGEST_EVENT_KEY/SIGNING_KEY` | Async workflows in production | Not needed for local dev (`npx inngest-cli dev`) |

## GitHub Integration Setup

ShipFlow connects repositories via a **GitHub App** (not a personal access
token), so access is installation-scoped and revocable per organization.

1. Go to **Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Set the webhook URL to `https://<your-domain>/api/webhooks/github`.
3. Subscribe to events: `Pull request`, `Pull request review`, `Push`,
   `Installation`.
4. Permissions: Repository → Contents (read), Pull requests (read/write),
   Metadata (read).
5. Generate a private key, copy the App ID, and set:
   `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_APP_WEBHOOK_SECRET`,
   `GITHUB_APP_SLUG`.
6. From the workspace's **GitHub** page, click **Connect GitHub** — this
   opens `https://github.com/apps/<slug>/installations/new`.

All repo data (file trees, PRs, diffs) is fetched **live** via Octokit at
request/workflow time — nothing is ever hardcoded.

## Inngest workflow explanation

Seven async functions (`packages/inngest/src/functions`) power every
long-running step of the delivery loop:

1. **`generatePrdFromRequest`** — chat transcript → structured PRD (AI SDK).
2. **`generateTasksFromPrd`** — approved PRD → ordered Kanban tasks.
3. **`analyzeRepository`** — runs once per connected repo; summarizes the
   codebase via Octokit + AI SDK.
4. **`processPullRequestEvent`** — normalizes a verified GitHub webhook into
   an upserted PR row and triggers a review.
5. **`runAiReview`** — fetches the live diff, reviews it against the linked
   PRD's acceptance criteria/security/performance/edge cases, persists
   blocking/non-blocking issues, and posts a summary comment on the PR.
6. **`checkReleaseReadiness`** — opens a pending human-approval release once
   a review comes back "ready".
7. **`syncBillingWebhook`** — applies verified Razorpay webhook events to
   organization plan/credits.

Locally, run `npx inngest-cli dev` alongside `pnpm dev` to see workflow runs
in the Inngest dev dashboard. In production, point Inngest Cloud at
`/api/inngest`.

## AI features implemented

All AI calls go through `packages/ai` (provider-agnostic via Vercel AI SDK —
swap `AI_PROVIDER=openai|anthropic` with no code changes):

- **Clarifying-question agent** — decides if a request needs follow-up
  questions, or if the capability already exists (education instead of
  building redundant features).
- **PRD generation** — structured output (problem statement, goals,
  non-goals, user stories, acceptance criteria, edge cases, success metrics).
- **Task breakdown** — PRD → ordered, independently-shippable engineering
  tasks.
- **Repository analysis** — summarizes an unfamiliar codebase for reviewer
  context.
- **AI code review** — evaluates a PR's diff against the linked PRD like a
  senior engineer: PRD gaps, security, performance, edge cases, code quality
  — categorized Blocking/Non-blocking with an explanation and suggested fix
  for every issue, never just a syntax check.

## Database schema notes

19 tables across 5 domains (see `docs/PRD.md` §7 for the full ERD/state
machine):

- **Auth** (BetterAuth-managed): `users`, `sessions`, `accounts`,
  `verifications`.
- **Orgs**: `organizations`, `organization_members` — every tenant-scoped
  table carries `organization_id`; all tRPC procedures resolve the org from
  session and filter by it.
- **Delivery loop**: `projects`, `feature_requests`, `chat_messages`, `prds`,
  `tasks`.
- **GitHub**: `repositories`, `pull_requests`, `review_runs`,
  `review_issues`, `webhook_events` (idempotency ledger for all webhooks).
- **Billing/Release**: `releases`, `subscriptions`, `invoices`.

## Design system

Every screen — landing, auth, onboarding, workspace — imports the same three
stylesheets and the same `<Theme>` provider from `@shipflow/ui`. The theme is
Astryx's `neutral` theme (muted warm grays) with exactly **one** override: a
solid indigo accent (`#4F46E5`) used only for primary actions, active nav
state, and links. No gradients, no extra colors, dark mode included for free
via Astryx's theme system.

## What's mocked vs. real

Per an explicit build-scope decision (see `docs/PRD.md` §0), **everything is
real, production-shaped code wired to environment variables** — Octokit,
Razorpay, Inngest, Drizzle/Postgres, and the AI SDK are all called for real,
not stubbed. The only things you need to supply yourself (because they
require accounts only you can create) are: a GitHub App, a Razorpay account,
an AI provider key, and a hosted Postgres database. Everything degrades to a
clear, actionable error message if a key is missing rather than silently
faking data.
