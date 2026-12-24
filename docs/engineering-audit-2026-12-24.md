# TaskPula Engineering Audit — Initial Review

Date: 2026-12-24
Repository: titang11/taskpula
Production branch: main
Working branch: audit/engineering-upgrade-2026-12

## Scope reviewed

- Public entry point: `index.html`
- Core participant application: `app.js`
- Participant modules: `modules.js`, `watch.js`, `circle.js`
- Administration: `admin.js`, `admin-extensions.js`
- Navigation and dynamic experience: `navigation.js`, `experience.js`
- Advertising: `ads.js`
- Offline support: `sw.js`
- Web app manifest and primary stylesheet references

This is an initial static review, not a penetration test or a complete runtime verification.

## Changes made on the working branch

1. Refreshed the service worker cache version and included the stylesheets and dynamically loaded experience script referenced by the current application.
2. Added service-worker activation handling so the updated worker takes control after installation.
3. Restricted runtime cache handling to same-origin GET requests and added successful static responses to the current cache.
4. Added a GitHub Actions quality gate for JavaScript syntax, manifest validity and local assets referenced by the HTML entry point.

## Findings requiring further verification

### P1 — Authorization and database policy verification

The browser application uses a Supabase publishable key. This is expected for a browser client and is not a server secret. Security depends on database grants, row-level security policies, storage policies and protected server-side functions.

Required follow-up:
- Inspect all deployed RLS policies and grants for profiles, tasks, submissions, wallet tables, payout requests, sponsor/campaign data, Circle, research, growth, advertisements and audit/fraud tables.
- Verify that browser clients cannot insert or modify wallet ledger entries, approve submissions, approve payouts, change staff access or bypass campaign budget controls.
- Verify private evidence storage and signed/download access.
- Confirm privileged RPCs validate the authenticated caller and enforce role checks internally.

No database policy has been changed in this review.

### P1 — Financial ledger reconciliation

Participant and admin interfaces derive some displayed totals by summing wallet transaction rows. Verify that the displayed balance matches the authoritative server-side ledger/balance function, including reversals, holds and payout reservations. Do not change wallet calculations until the deployed schema and ledger rules are confirmed.

### P2 — Submission integrity

Verify server-side duplicate prevention and eligibility checks for task, research, growth and Circle applications. Client-side checks are not security boundaries. Confirm evidence uploads are size/type constrained server-side and that failed database inserts do not leave orphaned storage objects indefinitely.

### P2 — Administrative operations

Review every admin mutation and confirm that RLS or server-side RPC authorization protects it independently of hidden UI controls. Confirm sensitive actions create durable audit events and that payout status changes cannot be used to fabricate payment completion.

### P2 — Runtime and accessibility verification

Run desktop and Android viewport checks for menu open/close, keyboard focus, Escape handling, all navigation destinations, form validation, empty/error states, modal focus, and reduced-motion behavior. Verify all controls have accessible names and adequate touch targets.

## Release controls

- Work on the audit branch; do not push changes directly to `main`.
- Do not run destructive database migrations or alter production financial records.
- Do not add paid services, subscriptions, API usage or hosting upgrades without owner approval.
- Merge and deploy only after the quality gate passes and financial/security checks are reviewed.
