# TaskPula Engineering Audit — Initial Review

Date: 2026-12-24
Repository: titang11/taskpula
Production branch: main
Working branch: audit/engineering-upgrade-2026-12
Supabase project: EarnLoop BW (`vmzsjkoandjqlzjvckqj`)

## Scope reviewed

- Public entry point: `index.html`
- Core participant application: `app.js`
- Participant modules: `modules.js`, `watch.js`, `circle.js`
- Administration: `admin.js`, `admin-extensions.js`
- Navigation and dynamic experience: `navigation.js`, `experience.js`
- Advertising: `ads.js`
- Offline support: `sw.js`
- Supabase public-schema table metadata, RLS policies, selected privileged function definitions, migrations, Edge Functions and database advisor findings

This is an initial static/database-configuration review, not a penetration test or complete runtime verification.

## Changes made on the working branch

1. Refreshed the service worker cache version and included the stylesheets and dynamically loaded experience script referenced by the current application.
2. Added service-worker activation handling so the updated worker takes control after installation.
3. Restricted runtime cache handling to same-origin GET requests and added successful same-origin responses to the current cache.
4. Added a GitHub Actions quality gate for JavaScript syntax, manifest validity and local assets referenced by the HTML entry point.
5. Added this audit record.

## Verified findings

### P1 — Payout reservation concurrency needs hardening

The deployed `request_wallet_payout` SECURITY DEFINER function calculates the member's available wallet balance and outstanding payout reservations, then inserts a new payout request. The function definition does not acquire a per-member transaction lock before that calculation. The deployed payout-request table has no unique constraint that serializes or prevents multiple simultaneous open requests.

This creates a plausible race: two concurrent requests from the same member may both read the same available balance before either insert becomes visible, potentially reserving more than the available balance. The existing balance guard is useful for ordinary sequential requests but does not, by itself, prove concurrency safety.

Required remediation:
- In a controlled staging database, serialize payout-request creation and payout settlement per member using the same transaction-scoped lock.
- Re-check available balance and open reservations after acquiring the lock.
- Add a concurrent integration test proving that simultaneous requests cannot reserve more than the available balance.
- Only then prepare and review a production migration.

**No production SQL or wallet data was changed.** This is intentionally held for a controlled database test because it affects real financial controls.

### P1 — Leaked-password protection is disabled

Supabase's security advisor reports that Auth leaked-password protection is disabled. Enable it in project Auth security settings after confirming the setting and expected user sign-in behavior. This is a configuration hardening item; no Auth setting was changed during this review.

### P1 — Privileged RPCs require explicit ACL review

Supabase reports six public SECURITY DEFINER functions as executable by the `authenticated` role:
- `process_wallet_payout`
- `request_wallet_payout`
- `review_growth_submission`
- `review_research_response`
- `taskpula_list_staff`
- `taskpula_set_admin_access`

The inspected function bodies use an empty search path and perform caller checks: payout settlement, research/growth review, staff listing and staff-access changes check the admin role; payout requests require an authenticated user and scope the request to `auth.uid()`. These checks are important and appear intentional for the current UI. The advisor warning is not proof of an exploit, but function EXECUTE grants for `anon`, `authenticated` and `PUBLIC` must be explicitly checked and minimized to the intended callers.

### P2 — RLS posture is present, but must be tested with adversarial identities

The inspected public tables have RLS enabled. The observed wallet transaction policy is read-only for the member's own rows (or staff), and no browser-facing INSERT/UPDATE policy was present for `wallet_transactions`. Payout requests are read-only through table policies and are created/processed through protected RPCs. Task, research and growth submissions have ownership and initial-status checks in their INSERT policies.

Remaining verification:
- Run negative tests as two ordinary authenticated users and an anonymous user.
- Verify storage policies for `task-evidence` and `taskpula-ads`.
- Review all function grants, views, triggers and RPCs, not only the six functions above.
- Verify staff and sponsor tenant boundaries.

### P2 — Duplicate task submission prevention

The browser prevents a second active submission in its interface, but that is not a security boundary. The observed task-submission INSERT policy enforces ownership, pending status and an active task, but does not itself express a per-user/per-task uniqueness condition. The current fraud view detects repeated member/task pairs; detection is not the same as prevention.

Test the intended resubmission rules and, if only one active submission is permitted, implement an appropriate database-side guard without blocking legitimate resubmissions after rejection.

### P2 — Performance advisor findings

Supabase reports missing covering indexes for several foreign keys, two RLS policies that re-evaluate auth functions per row, and multiple permissive policies on several tables. These are performance/maintainability findings, not confirmed data-exposure vulnerabilities. Review query plans and actual workload before adding indexes or consolidating policies.

## Financial display reconciliation

Participant and admin interfaces derive some displayed totals by summing wallet transaction rows. Reconcile those displays with the authoritative ledger rules, including reversals and payout reservations. Do not change wallet calculations until the complete ledger and settlement semantics are verified.

## Administrative and application verification

- Review every admin mutation and confirm that RLS or server-side RPC authorization protects it independently of hidden UI controls.
- Confirm sensitive actions create durable audit events and payout status changes cannot fabricate payment completion.
- Verify evidence uploads are constrained server-side and failed submissions do not leave unmanaged storage objects.
- Run desktop and Android checks for menu behavior, keyboard focus, Escape handling, all navigation destinations, form validation, empty/error states, modal focus and reduced-motion behavior.

## Release controls

- Work on the audit branch; do not push changes directly to `main`.
- Do not run destructive database migrations or alter production financial records.
- Do not add paid services, subscriptions, API usage or hosting upgrades without owner approval.
- Merge and deploy only after the quality gate passes and the financial/security blockers are reviewed.
