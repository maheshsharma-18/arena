# ShipFlow AI — Product Requirements Document

**Status:** v1.0 · **Owner:** Founding Engineering · **Last updated:** 2026-07-04

> ShipFlow AI is an AI-assisted product delivery platform that takes a feature
> idea from a raw request all the way to a shipped, human-approved release —
> `Request → PRD → Tasks → Code → AI Review → Fixes → Re-Review → Human Approval → Ship`.

---

## 0. Decisions Log (read this first)

Several choices below deliberately override or clarify the base spec, based on
explicit direction from the product owner during discovery. Each is called out
so nobody "fixes" it back by accident.

| Topic | Decision | Why |
|---|---|---|
| Design system | **Astryx** (`@astryxdesign/*`, Meta's open-source design system) is used **everywhere** — landing, auth, onboarding, and the entire workspace — instead of Shadcn/Tailwind-only UI. | Requested explicitly. Astryx ships 150+ accessible, themeable components, is StyleX-based but exposes plain `className` overrides, and its `neutral` theme is inherently minimal (muted warm grays), matching the "completely minimalistic, solid colors" mandate. |
| Auth | **BetterAuth**, per the original ShipFlow tech spec (not Clerk). | When the two instructions conflicted, the product owner explicitly re-confirmed BetterAuth during discovery. |
| Landing → Signup bridge | A single, large, borderless textbox is the hero of the landing page. Pressing **Enter** stores the draft prompt (session storage) and routes straight to `/sign-up`. | Mirrors the "type anything, get moving immediately" pattern popularized by ChatGPT / v0 / Lovable / Bolt landing pages (see §2 Research). |
| Post-signup routing | BetterAuth `onSuccess` → server checks `user.onboardingComplete`. First-ever session → `/onboarding` (3–4 short questions). Returning/complete users → `/workspace` directly, with chat + codebase already wired to their most recent (or newly created) project. | Matches Clerk's own documented onboarding-flow pattern (session-claim gate in middleware), adapted to BetterAuth's session object. |
| Implementation depth | Full, production-shaped code against **real SDKs** (Octokit, Razorpay, Inngest, Drizzle/Postgres, Vercel AI SDK) wired to environment variables — not hardcoded/mocked data — but shipped without live third-party accounts. The user will drop in their own keys post-delivery. | Explicit choice: "write real code, add keys later." |
| Database | PostgreSQL + Drizzle ORM. | Explicit choice. |
| AI provider | Provider-agnostic via Vercel AI SDK (`ai` package) — defaults to OpenAI, swappable to Anthropic/others with one env var. | Explicit choice ("either/swappable"). |
| Monorepo tool | Turborepo + pnpm workspaces (not Nx/Bazel) — smallest-friction tool that satisfies "proper monorepo, separate apps/packages" and is what nearly every tRPC/Next.js reference stack (create-t3-turbo, Cal.com, Dub) uses. | Research-backed, see §2. |

---

## 1. Product Overview

### 1.1 Problem statement
Engineering teams lose enormous time in the handoff zones between "someone
wants a feature" and "a feature is safely in production": vague requests,
missing PRDs, undocumented acceptance criteria, review back-and-forth, and no
single source of truth connecting the request to the code that shipped it.

### 1.2 Vision
ShipFlow AI is the system of record for the *entire* feature lifecycle. A
product owner (or their customer) describes what they want in plain English.
An AI agent turns that into a real PRD, breaks it into tasks, tracks the
GitHub pull request that implements it, reviews that PR against the PRD like a
senior engineer would, and hands off to a human for the final "ship" decision.

### 1.3 Goals
- Turn an unstructured request into a structured PRD in under 2 minutes.
- Give every feature a single, auditable timeline: PRD → tasks → PR → reviews → approval → ship.
- Make AI code review evaluate *product intent*, not just syntax.
- Support real multi-tenant orgs with plan-gated usage (free vs paid, AI review credits, repo limits).
- Ship a workspace that feels as considered and fast as Linear/Height, wearing Astryx's calm, minimal visual language.

### 1.4 Non-goals (v1)
- Not a general project-management tool (no arbitrary issue types, no Gantt charts).
- Not a code-hosting platform — GitHub remains the source of truth for code.
- Not a full CI/CD system — ShipFlow reads PR/CI status, it doesn't replace GitHub Actions.
- No mobile native apps in v1 (responsive web only).
- No self-hosted/on-prem AI models in v1 (cloud model providers only, but swappable).

### 1.5 Primary personas
| Persona | Needs |
|---|---|
| **Founder / PM** ("Priya") | Wants to describe a feature in a sentence and get a real PRD without writing one herself. |
| **Tech Lead** ("Rohan") | Wants tasks auto-generated from the PRD, a Kanban board, and confidence that AI review actually checks against the PRD before a human has to look. |
| **Engineer / Coding Agent** ("Dev") | Wants a clear task, a connected repo, and fast, actionable review feedback instead of generic linting comments. |
| **Approver / Eng Manager** ("Human-in-the-loop") | Wants one screen showing PRD + tasks + PR + full AI review history before clicking Approve & Ship. |

---

## 2. Research & Inspiration (what we looked at, and what we borrowed)

We reviewed the current market of "AI-assisted delivery" and "AI code review"
tools, plus reference monorepo/SaaS starters and minimalist marketing sites,
before finalizing IA and interaction patterns.

**AI code review products** — CodeRabbit, Greptile, Graphite Agent, Qodo,
GitHub Copilot Code Review, Sourcery, BugBot ([comparison research][1][2][4]):
- Nearly all categorize issues by **severity** (blocking vs. non-blocking / critical vs. nit) and post **structured summaries + inline comments** — we adopt the same Blocking/Non-blocking split for ShipFlow's AI Review Loop.
- The best tools (Greptile, Qodo) reason over the **whole repo graph**, not just the diff — informs our "Repository Analysis" Inngest workflow that indexes a repo on connect, not just on PR-open.
- CodeRabbit's "Learnings" (adjusting future review based on past interactions) inspired our **Review History** page doubling as a feedback loop surface, not just a log.

**Delivery / workflow tools** — Linear, Height, and Graphite's "stacked PR +
agent" workflow inspired the **Kanban Task Board** interaction and the calm,
keyboard-first, low-chrome visual density we're aiming for (dense information,
minimal ornamentation, no heavy gradients/shadows).

**"Type anything to start" landing pages** — v0.dev, Lovable, Bolt.new, and
ChatGPT's own homepage all use a single large prompt box as the *entire*
above-the-fold hero, with Enter-to-submit routing straight into the product.
We adopt this exact pattern: the box is the hero, not a search bar bolted onto
a traditional marketing layout.

**Auth/onboarding gating** — Clerk's own documented pattern ([Clerk docs][3])
stores an `onboardingComplete` boolean and gates it in middleware/layout,
redirecting incomplete users to `/onboarding` and complete users straight into
the app. We reproduce this pattern using BetterAuth's session + a
`users.onboarding_completed_at` column, checked in Next.js middleware.

**Monorepo reference structure** — create-t3-turbo, Cal.com, and Dub.co all
use **Turborepo + pnpm workspaces** with a `apps/*` (deployable) / `packages/*`
(shared libraries) split, tRPC for typed APIs, and Drizzle/Prisma against
Postgres. We mirror that shape exactly (see §6).

**Design system** — Astryx (this repo's attached library) is Meta-internal
proven at 13,000+ apps, ships a dedicated **neutral theme** described as
"restrained warm grays… minimal and quiet, so the content stays the focus" —
this is precisely the "completely minimalistic, simple solid colors" brief, so
we standardize the entire product on `@astryxdesign/theme-neutral` with a thin
custom brand accent (single solid indigo, used sparingly for primary actions
only).

Sources consulted: AI code review tool roundups [1][2][4][5]; Clerk onboarding
flow docs [3].

[1]: https://dev.to/heraldofsolace/the-6-best-ai-code-review-tools-for-pull-requests-in-2025-4n43
[2]: https://toolradar.com/blog/best-code-review-tools
[3]: https://clerk.com/docs/references/nextjs/add-onboarding-flow
[4]: https://sourcegraph.com/blog/automated-code-review-tools
[5]: https://www.devtoolsacademy.com/blog/state-of-ai-code-review-tools-2025

---

## 3. Design Principles & Visual System

1. **Minimal, solid, quiet.** No gradients, no drop shadows beyond Astryx's
   `--shadow-low` token, no decorative illustrations. Flat solid fills, one
   accent color, generous whitespace via the 4px/8px Astryx spacing scale.
2. **One system for the whole product.** Landing, auth, onboarding, and
   workspace all import the same three stylesheets (`reset.css`,
   `astryx.css`, `theme-neutral/theme.css`) and the same `<Theme>` provider —
   zero one-off CSS frameworks.
3. **Content over chrome.** Borrowed from Astryx's own principle "guidance
   over enforcement" — the UI gets out of the way of the PRD text, the code
   diff, the chat thread.
4. **Keyboard-first.** Enter submits. `Cmd/Ctrl+K` opens the Astryx
   `CommandPalette` everywhere in the workspace. Kanban cards are
   arrow-key navigable.
5. **Predictable states.** Every async action (PRD generation, AI review,
   repo analysis) has an explicit, visible state using Astryx `ProgressBar`,
   `Skeleton`, and `Toast` — mirroring the requirement that "workflow progress
   should be visible inside the application."

### 3.1 Theme
- Base: `@astryxdesign/theme-neutral` (warm neutral grays, Lucide icons).
- Single brand accent: **Indigo `#4F46E5`** solid fill, used only for the
  primary CTA button, active nav item indicator, and links — mapped via
  Astryx's `defineTheme` token override (`--color-accent-*`), not by fighting
  the theme with ad-hoc colors.
- Dark mode: shipped for free via Astryx's theme system (`data-astryx-theme`
  media/manual toggle) — off by default, toggle lives in workspace settings.
- Typography: Astryx default type scale (system UI stack); no custom webfonts
  (keeps the minimal, fast-loading mandate and avoids external font requests
  breaking in sandboxed previews).
- Iconography: Lucide (bundled with the neutral theme) exclusively — no mixed
  icon sets.
- Radius/shadow: Astryx tokens only (`--radius-element`, `--radius-container`,
  `--shadow-low/med`). No custom border-radius values anywhere.

### 3.2 Astryx component inventory mapped to ShipFlow surfaces

| Surface | Astryx components used |
|---|---|
| Landing hero textbox | `TextArea` (auto-grow), `IconButton` (send), `Kbd` (⏎ hint), `VStack`/`Center` |
| Landing marketing | `Section`, `HStack`/`VStack`, `Grid`, `Card`, `Badge`, `Button`, `Heading`, `Text`, `Link`, `Divider`, `TopNav` |
| Auth pages | `Card`, `FormLayout`, `Field`, `TextInput`, `Button`, `Divider`, `Toast`, `FieldStatus` |
| Onboarding | `Dialog`/`Layer` stepper, `RadioList`, `CheckboxList`, `SelectableCard`, `ProgressBar`, `Button` |
| App shell | `AppShell`, `TopNav`, `SideNav`, `NavItem`, `NavMenu`, `MobileNav`, `CommandPalette`, `Avatar`, `DropdownMenu` |
| Dashboard | `Grid`, `Card`, `StatusDot`, `EmptyState`, `Skeleton`, `Table` |
| Feature Requests | `Table`, `Badge`, `Selector`, `Pagination`, `ClickableCard` |
| Chat / intake agent | `Chat/*` family — `ChatLayout`, `ChatMessageList`, `ChatMessage`, `ChatMessageBubble`, `ChatComposer`, `ChatComposerInput`, `ChatToolCalls`, `ChatSystemMessage`, `useChatStreamScroll` |
| PRD Editor | `FormLayout`, `Field`, `TextArea`, `Markdown`, `Tabs`(`TabList`), `Toolbar`, `Banner` |
| Task Board (Kanban) | `Card`, `Badge`, `Avatar`, `DropdownMenu`, `Resizable` (columns), `EmptyState` |
| GitHub Integration | `Card`, `Button`, `Table`, `StatusDot`, `Tooltip`, `CodeBlock` |
| PR Review | `CodeBlock`, `Tabs`, `Badge` (Blocking/Non-blocking), `Timestamp`, `Collapsible`, `HoverCard` |
| Review History | `Timeline`-style via `List` + `Divider` + `Timestamp` + `Citation` |
| Billing | `Card`, `Table`, `Badge`, `ProgressBar` (usage), `Button`, `Dialog` (confirm plan change) |
| Approval & Release | `Card`, `Checklist` via `CheckboxList`, `Banner`, `Button`, `Dialog` (confirm release) |
| Global | `Toast`, `Spinner`, `Tooltip`, `VisuallyHidden`, `Skeleton`, `Command Palette`, `Breadcrumbs` |

---

## 4. Information Architecture / Sitemap

```
/                          Landing page (marketing + hero textbox)
/sign-up                   BetterAuth sign-up (email+pass, GitHub OAuth)
/sign-in                   BetterAuth sign-in
/onboarding                Multi-step onboarding (new users only)
/workspace                          → redirects to /workspace/[activeOrg]
/workspace/[org]                    Dashboard (home)
/workspace/[org]/chat                Feature intake chatbot (agent conversation)
/workspace/[org]/chat/[requestId]    Specific feature-request conversation
/workspace/[org]/requests            Feature Requests list
/workspace/[org]/requests/[id]       Feature Request detail (source, status)
/workspace/[org]/prd/[id]            PRD editor / viewer
/workspace/[org]/projects            Projects list
/workspace/[org]/projects/[id]       Project view (tabs: Overview / Tasks / PRs / Reviews)
/workspace/[org]/projects/[id]/tasks Kanban task board
/workspace/[org]/github               GitHub integration & repo connection
/workspace/[org]/github/[repo]/pr/[n] Pull request review detail
/workspace/[org]/reviews              Review history (cross-project)
/workspace/[org]/releases/[id]        Human approval & release screen
/workspace/[org]/billing              Plans, usage, invoices (Razorpay)
/workspace/[org]/settings             Org, members, API keys, integrations
/workspace/[org]/settings/profile     User profile & appearance (theme toggle)
/api/trpc/[trpc]           tRPC HTTP handler
/api/auth/[...all]         BetterAuth handler
/api/webhooks/github       GitHub webhook receiver
/api/webhooks/razorpay     Razorpay webhook receiver
/api/inngest               Inngest function serve endpoint
```

---

## 5. Core User Flows

### 5.1 Landing → Signup (the flow explicitly requested)
1. Visitor lands on `/`. Hero is a single, large Astryx `TextArea` styled
   border-less with a solid subtle surface background, placeholder: *"Describe
   a feature you want to ship…"*.
2. User types anything and presses **Enter** (Shift+Enter = newline, matching
   the Astryx `ChatComposer` convention already in the library).
3. Client stores the draft text in `sessionStorage['shipflow:draft-prompt']`
   and performs `router.push('/sign-up?draft=1')`.
4. No account/API call happens before auth — we don't want to create data for
   anonymous users; the prompt is only claimed after a session exists.

### 5.2 Signup → Routing decision
1. User completes BetterAuth sign-up (email/password or GitHub OAuth).
2. On success, our `after-sign-up` hook creates: a `User` row, a personal
   `Organization` (name defaults to "{name}'s workspace"), and an
   `OrganizationMember` (role `owner`). `onboarding_completed_at` is `null`.
3. Server-side layout guard (`/workspace/layout.tsx` + middleware) checks the
   flag:
   - `null` → redirect to `/onboarding`.
   - set → redirect straight to `/workspace/[org]` — "the chatbot and
     codebase are fully operational," i.e. the default project's chat and
     GitHub connection state render immediately, no extra gate.
4. If a draft prompt exists in `sessionStorage`, it is submitted as the first
   chat message the moment the user lands in `/workspace/[org]/chat` — so the
   text they typed on the landing page is truly the seed of their first
   feature request.

### 5.3 Onboarding (new accounts only)
Four short screens, one question each, Astryx `RadioList`/`SelectableCard` +
`ProgressBar` header, skip-friendly, ~30 seconds total:
1. **Role** — "What best describes you?" (Founder/PM, Engineering lead,
   Developer, Other).
2. **Team size** — Solo, 2–10, 11–50, 50+.
3. **What are you building?** free-text (prefills with the landing-page draft
   prompt if present) — becomes the first feature request automatically.
4. **Connect GitHub?** — Connect now / Skip for now (can connect later from
   `/workspace/[org]/github`).

On completion: `onboarding_completed_at = now()`, an initial `Project` +
`FeatureRequest` are created from step 3's answer, and the user is redirected
into `/workspace/[org]/chat/[requestId]` where the AI agent immediately starts
the "gather missing requirements" conversation.

### 5.4 The Core Delivery Loop (Phases 1–5, unchanged from spec)
`Feature Request → PRD → Tasks → Code → AI Review → Fixes → Re-Review → Human
Approval → Ship` — implemented as described in the original brief; detailed
state machine in §7.3.

---

## 6. Technology Stack

| Layer | Choice | Notes |
|---|---|---|
| Monorepo | **Turborepo + pnpm workspaces** | `apps/*` deployable, `packages/*` shared |
| Web app | **Next.js 15 (App Router, React 19)** | `apps/web` |
| API layer | **tRPC v11** | Routers in `packages/api`, consumed type-safe from `apps/web` |
| Design system | **Astryx** (`@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@astryxdesign/cli`) | See §3 |
| Auth | **BetterAuth** | Email/password + GitHub OAuth provider (dual purpose: login and repo-connect scope) |
| Database | **PostgreSQL** | Modeled for Neon/Supabase/RDS; local Postgres for dev |
| ORM | **Drizzle ORM** + drizzle-kit | `packages/db` |
| Billing | **Razorpay** (Orders + Subscriptions API, webhook-verified) | `packages/billing` |
| GitHub integration | **Octokit** (REST + GraphQL + Webhooks) | `packages/github` |
| AI | **Vercel AI SDK (`ai`)** with swappable provider (`@ai-sdk/openai` default, `@ai-sdk/anthropic` alt) | `packages/ai` |
| Async workflows | **Inngest** | `packages/inngest`, served at `/api/inngest` |
| Styling primitives | StyleX (via Astryx, pre-built CSS — no local StyleX babel plugin needed) | |
| Hosting | **Vercel** (web + serverless functions), Neon (Postgres), Inngest Cloud | |
| Testing | Vitest + Testing Library (unit), Playwright (e2e smoke) | |
| Lint/format | ESLint (flat config) + Prettier, shared via `packages/config` | |

---

## 7. Data Model (Drizzle / Postgres)

### 7.1 Entity overview
```
User ─┬─< OrganizationMember >─┬─ Organization ─┬─< Project >─┬─< FeatureRequest >── PRD (1:1)
      │                        │                 │             │        │
      │                        │                 │             │        └─< Task (Kanban)
      │                        │                 │             │
      │                        │                 │             └─< Repository >─< PullRequest >─< ReviewRun >─< ReviewIssue
      │                        │                 │
      │                        │                 └─< Subscription (Razorpay) ─< Invoice
      │                        │
      └── Account (BetterAuth OAuth) / Session (BetterAuth)
```

### 7.2 Table summary (Drizzle schema, `packages/db/schema`)

| Table | Key columns |
|---|---|
| `users` | id, name, email, image, onboarding_completed_at, role_pref, team_size_pref, created_at |
| `organizations` | id, name, slug, plan (`free`\|`pro`\|`scale`), ai_review_credits, repo_limit, created_at |
| `organization_members` | org_id, user_id, role (`owner`\|`admin`\|`member`), created_at |
| `accounts` / `sessions` / `verifications` | BetterAuth-managed tables |
| `projects` | id, org_id, name, description, default_repository_id, created_at |
| `feature_requests` | id, project_id, source (`chat`\|`email`\|`ticket`\|`call`\|`manual`), title, raw_input, status (`clarifying`\|`prd_ready`\|`planning`\|`in_dev`\|`in_review`\|`fix_needed`\|`approved`\|`shipped`\|`rejected`), created_by, created_at |
| `chat_messages` | id, feature_request_id, role (`user`\|`assistant`\|`system`\|`tool`), content, tool_calls (jsonb), created_at |
| `prds` | id, feature_request_id, problem_statement, goals (jsonb[]), non_goals (jsonb[]), user_stories (jsonb[]), acceptance_criteria (jsonb[]), edge_cases (jsonb[]), success_metrics (jsonb[]), version, status (`draft`\|`approved`), created_at |
| `tasks` | id, prd_id, project_id, title, description, status (`todo`\|`in_progress`\|`in_review`\|`done`), assignee_id, order, created_at |
| `repositories` | id, org_id, project_id, github_installation_id, owner, name, default_branch, connected_at |
| `pull_requests` | id, repository_id, feature_request_id, number, title, html_url, head_sha, base_sha, status (`open`\|`merged`\|`closed`), created_at, updated_at |
| `review_runs` | id, pull_request_id, trigger (`initial`\|`re_review`), status (`queued`\|`running`\|`completed`\|`failed`), summary, verdict (`ready`\|`changes_requested`), model, created_at, completed_at |
| `review_issues` | id, review_run_id, severity (`blocking`\|`non_blocking`), category (`prd_gap`\|`security`\|`performance`\|`quality`\|`edge_case`), file_path, line, title, explanation, suggested_fix, resolved_at |
| `releases` | id, feature_request_id, approved_by, approved_at, status (`pending`\|`approved`\|`rejected`\|`shipped`), notes |
| `subscriptions` | id, org_id, razorpay_customer_id, razorpay_subscription_id, plan, status, current_period_end |
| `invoices` | id, subscription_id, razorpay_invoice_id, amount, currency, status, issued_at |
| `webhook_events` | id, source (`github`\|`razorpay`), event_type, payload (jsonb), processed_at — idempotency ledger |

### 7.3 Feature Request state machine
```
clarifying → prd_ready → planning → in_dev → in_review ⇄ fix_needed → approved → shipped
                                                                     ↘ rejected
```
- `in_review ⇄ fix_needed` loops until the QA agent's `review_runs.verdict = 'ready'`.
- Only a human `release` approval (role `admin`/`owner`) can move `approved → shipped`.

---

## 8. API Surface (tRPC routers, `packages/api/src/router`)

| Router | Key procedures |
|---|---|
| `organization` | `list`, `create`, `switch`, `inviteMember`, `updateSettings` |
| `project` | `list`, `create`, `get`, `update`, `archive` |
| `featureRequest` | `list`, `create` (from chat/manual), `get`, `updateStatus` |
| `chat` | `sendMessage` (streams via AI SDK), `getMessages`, `generatePrd` (triggers Inngest) |
| `prd` | `get`, `update`, `approve`, `regenerateSection` |
| `task` | `listByProject` (Kanban columns), `create`, `move`, `update`, `delete` |
| `github` | `getInstallUrl`, `listRepos`, `connectRepo`, `disconnectRepo`, `listPullRequests`, `getPullRequest` |
| `review` | `trigger` (enqueues Inngest AI review), `list`, `get`, `resolveIssue` |
| `release` | `get`, `approve`, `reject`, `markShipped` |
| `billing` | `getPlans`, `createCheckout` (Razorpay order), `getSubscription`, `getUsage` |
| `user` | `getProfile`, `updateOnboarding`, `completeOnboarding` |

All routers are wrapped with a `protectedProcedure` (BetterAuth session +
org-membership check) except `billing.getPlans` and health checks.

---

## 9. Async Workflows (Inngest, `packages/inngest/src/functions`)

| Function | Trigger | Steps |
|---|---|---|
| `generatePrdFromRequest` | event `feature_request/clarified` | Fetch chat transcript → AI SDK structured-output PRD → persist `prds` row → emit `prd/generated` |
| `generateTasksFromPrd` | event `prd/approved` | AI SDK task breakdown → persist `tasks` rows in `todo` column → emit `tasks/generated` |
| `analyzeRepository` | event `repository/connected` | Octokit: clone tree via API, summarize structure/stack via AI → cache summary on `repositories.metadata` |
| `processPullRequestEvent` | GitHub webhook (`pull_request.opened|synchronize`) | Verify signature → upsert `pull_requests` → emit `review/requested` |
| `runAiReview` | event `review/requested` or `review/re_requested` | Octokit: fetch diff/changed files → AI SDK review against PRD+acceptance criteria+security+perf+edge cases → persist `review_runs`/`review_issues` → Octokit: post PR comment → emit `review/completed` |
| `checkReleaseReadiness` | event `review/completed` (verdict=ready) | Aggregate PRD/tasks/PR/review state → move `feature_requests.status = 'approved'`-pending → notify org |
| `syncBillingWebhook` | Razorpay webhook | Verify signature → upsert `subscriptions`/`invoices` → adjust `organizations.plan`/credits |

All functions are visible to the user via a `WorkflowStatus` component
(polling `review_runs.status`/toast + `ProgressBar`) — satisfies "workflow
progress should be visible inside the application."

---

## 10. SaaS / Multi-tenancy & Billing

- Every data table with tenant-scoped data carries `org_id`; all tRPC
  procedures resolve the active org from the session and filter by it —
  no cross-tenant queries are possible by construction.
- Plans (mirrors "Free vs paid, usage limits, AI review credits, repo limits,
  premium workflow features"):

| Plan | Price (Razorpay) | Repos | AI review credits/mo | Seats | Notes |
|---|---|---|---|---|---|
| Free | ₹0 | 1 | 20 | 3 | Community support |
| Pro | ₹1,999/mo | 5 | 300 | 10 | Priority queue for reviews |
| Scale | ₹7,999/mo | Unlimited | Unlimited | Unlimited | SSO-ready, dedicated review concurrency |

- Razorpay Orders API for one-time/checkout, Subscriptions API for recurring;
  webhook (`/api/webhooks/razorpay`) is the single source of truth for plan
  state (never trust the client after checkout redirect).

---

## 11. GitHub Integration

- Connect via a **GitHub App** (not just OAuth) so ShipFlow gets
  installation-scoped, repo-selectable access and webhook delivery without
  broad personal-account permissions.
- Webhooks subscribed: `installation`, `pull_request`, `pull_request_review`,
  `push` (for `synchronize` diff refresh), `issue_comment` (future: chat-ops).
- All webhook payloads are (a) HMAC-signature verified, (b) written to
  `webhook_events` for idempotency/audit, then (c) translated into an Inngest
  event — no business logic lives directly in the webhook route handler.
- No hardcoded PR data anywhere: repo lists, PR metadata, diffs, and file
  contents are always fetched live through Octokit at request/workflow time
  (cached only as derived `review_runs`/`review_issues` artifacts).

---

## 12. Non-Functional Requirements

- **Performance:** landing page LCP < 1.5s (static, no external fonts/images
  blocking render); workspace TTI < 2.5s on cached session.
- **Accessibility:** inherited from Astryx (WAI-ARIA compliant primitives);
  target WCAG 2.1 AA across all first-party screens.
- **Security:** BetterAuth session cookies (httpOnly, secure, sameSite=lax);
  all webhooks signature-verified; secrets only ever read server-side from
  env vars; Drizzle parameterized queries (no raw string interpolation).
- **Observability:** Inngest dashboard for workflow runs; structured logs
  (pino) around AI calls and webhook processing.
- **Internationalization:** English only for v1; copy isolated in
  `packages/config/i18n` for future extraction.

---

## 13. Success Metrics

- Time from "feature request created" → "PRD ready": median < 5 minutes.
- % of PRDs approved without manual edits.
- AI review cycle count per feature before human approval (target: ≤ 2).
- Landing-page textbox → completed signup conversion rate.
- Weekly active organizations, paid conversion rate, churn.

---

## 14. Structured To-Do Outline (build roadmap)

### Phase 0 — Foundations
- [x] Research competitive landscape & design inspiration (this doc, §2)
- [x] Turborepo + pnpm workspace scaffold (`apps/*`, `packages/*`)
- [x] Shared configs: `tsconfig`, ESLint flat config, Prettier
- [x] Postgres provisioned locally; `packages/db` Drizzle schema + migrations
- [x] Astryx installed + `theme-neutral` wired through a shared `packages/ui` provider

### Phase 1 — Auth, Landing, Onboarding (explicit ask, highest priority)
- [x] BetterAuth setup (email/password + GitHub OAuth provider) in `apps/web`
- [x] Landing page: hero textbox (Enter → `/sign-up`), marketing sections, Astryx theming
- [x] Sign-up / Sign-in pages (Astryx `Card`/`FormLayout`)
- [x] Post-signup hook: create user/org/member rows
- [x] Middleware/layout guard: onboarding-complete gate
- [x] Onboarding flow: 4-step wizard, writes `onboarding_completed_at`, seeds first project+request
- [x] Redirect-to-workspace with draft prompt carry-over

### Phase 2 — Workspace Shell & Chat (explicit ask: chatbot fully operational)
- [x] `AppShell` + `SideNav` + `TopNav` + `CommandPalette`
- [x] Dashboard home (org overview cards)
- [x] Chat intake using Astryx `Chat/*` family + AI SDK streaming route
- [x] `chat.sendMessage` tRPC + streaming endpoint, persists `chat_messages`
- [x] "Generate PRD" action from a chat thread (Inngest trigger)

### Phase 3 — PRD, Tasks, Projects
- [x] PRD editor/viewer page (structured sections, edit + approve)
- [x] Task generation (Inngest) + Kanban board (drag/drop columns)
- [x] Feature Requests list + detail page
- [x] Projects list + project overview tabs

### Phase 4 — GitHub Integration & PR Review
- [x] GitHub App connect flow + repo picker
- [x] Webhook receiver + `webhook_events` ledger
- [x] `processPullRequestEvent` + `runAiReview` Inngest functions (Octokit + AI SDK)
- [x] PR Review detail page (diff viewer, blocking/non-blocking issues)
- [x] Review History page

### Phase 5 — Human Approval & Release
- [x] Release/approval screen (checklist: PRD, tasks, PR, review history)
- [x] Approve/reject actions, `releases` table, "Shipped" status propagation

### Phase 6 — Billing & Multi-tenant polish
- [x] Razorpay checkout + webhook, plan gating middleware
- [x] Usage/credits UI on billing page
- [x] Org settings, member invites, role-based access checks

### Phase 7 — Hardening
- [ ] Playwright smoke tests for the 5 core flows
- [ ] Rate limiting on public API routes
- [ ] Production deployment guide (Vercel + Neon + Inngest Cloud + GitHub App + Razorpay live keys)

*(Checkboxes reflect what ships in this delivery pass — Phase 7 is documented but left for the user's own hardening pass before going live with real traffic.)*

---

## 15. Component/Package Inventory for Future Implementation

```
apps/
  web/                  Next.js 15 app (App Router) — all pages from §4
  docs/                 (optional) lightweight internal docs site
packages/
  db/                   Drizzle schema, migrations, seed script, typed client
  api/                  tRPC routers + context (BetterAuth session, org resolver)
  auth/                 BetterAuth server config + client hooks, shared between web/api
  ui/                   Astryx theme provider, brand token overrides, shared layout primitives
  ai/                   AI SDK provider factory, PRD/task/review prompt templates + Zod schemas
  github/               Octokit client factory, GitHub App auth, webhook signature verify
  billing/              Razorpay client, plan config, webhook signature verify
  inngest/              Inngest client + all workflow functions from §9
  config/               shared tsconfig, eslint config, env schema (zod), i18n strings
```

---

## 16. Open Questions / Risks (tracked, not blocking)
- GitHub App creation, Razorpay account, and AI provider keys must be created
  by the product owner (cannot be provisioned inside this sandbox) — everything
  is wired to `.env` and documented in the README's setup section.
- Real-time collaborative PRD editing (multi-cursor) is out of scope for v1;
  edits are last-write-wins with optimistic UI.
- Kanban drag-and-drop library choice: `@dnd-kit` (lightweight, accessible,
  composes cleanly with Astryx `Card`).
