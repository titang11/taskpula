# TaskPula Phase 1 — Repository and Security Baseline Audit

**Audit date:** 5 December 2026  
**Repository:** `titang11/taskpula`  
**Production branch reviewed:** `main`  
**Production commit reviewed:** `4ebee6e64aa83d267be19eb98243cdef7050ccff`  
**Scope:** Read-only review of repository metadata, source files, migration history in Git, tests, CI configuration, and open pull requests.

## 1. Safety boundary

This audit branch contains documentation only. No production Supabase database, authentication users, member records, wallet rows, campaign funding records, payout requests, storage objects, secrets, or deployed Edge Functions were changed. No migration was applied. No pull request was merged. No production deployment was triggered.

## 2. Repository baseline

The project is a static HTML/CSS/JavaScript application deployed through GitHub Pages, backed by Supabase. The repository contains:
- Member, navigation, campaign, task, Circle, wallet-presentation, and administrator JavaScript modules.
- White/silver glass styling in `brand-glass.css` and existing homepage banner styling.
- Supabase migrations, two Edge Functions (`taskpula-banner-track` and `taskpula-watch-earn`), and operational documentation.
- GitHub Actions preflight workflow and Python contract tests.

The README describes existing authentication, member submissions, private evidence storage, campaign funding controls, ledger-derived wallet balances, Circle, and admin workflows. It also records that live end-to-end testing remains outstanding, cash-out/provider integration is not enabled, and Supabase leaked-password protection still needs enabling.

## 3. Open pull request review

### PR #2 — Premium TaskPula redesign
- Branch: `premium-ui-redesign`
- Status: open draft.
- Branch comparison: 3 commits ahead and 106 commits behind `main`; branch history is diverged.
- The patch is based on an older homepage structure and reintroduces the removed hero copy and older page layout.
- Its styling uses a navy/cream/wood palette, which does not match the currently confirmed white/silver glassmorphism direction.
- It adds generic sponsored-placement placeholders rather than reusing the existing live advertisement carousel.
- It retains business client-portal explanatory copy that conflicts with the current admin-managed business-onboarding model.

**Disposition:** Do not merge PR #2 as-is. Treat it as a design reference only. Rebuild selected useful responsive patterns on a fresh branch from current `main`.

### PR #6 — Audit remediation: wallet, reward budgets and banner viewability
- Branch: `fix/security-financial-integrity-audit`
- Status: open draft.
- Branch comparison: 11 commits ahead and 8 commits behind `main`; branch history is diverged.
- It changes application JavaScript, the banner tracking Edge Function, and proposes a 477-line SQL migration.

**Blocking finding — SQL syntax defect:** In the proposed migration, the `private.validate_submission()` function body opens with `as $` and closes with `end $;` rather than using a matching dollar-quote delimiter such as `as $$ ... end $$;`. This is invalid PL/pgSQL function-body quoting and is expected to prevent the migration from parsing. The static contract test does not check this delimiter, so a passing text-based test would not establish SQL validity.

**Additional review required:** The migration defines `private.enforce_campaign_funding_entry()` and `private.enforce_campaign_activation()`, but the proposed migration diff does not show trigger creation for those functions. Verify whether suitable triggers already exist in the live schema and in the checked-in migration chain; otherwise the functions will not enforce anything. Do not assume their existence based only on function definitions.

**Additional test gaps:** Review lock ordering and concurrency behavior, campaign-budget reservation semantics, idempotency-key uniqueness, payout state transitions, and banner visitor-hash/viewability trust assumptions using a disposable database. The browser's viewability duration is a client-reported signal; the server-side dwell threshold and deduplication are useful controls but do not independently prove genuine human visibility.

**Disposition:** Do not merge or apply PR #6 as-is. Correct the SQL, reconcile the branch with current `main`, inspect all changed functions against the live schema, and pass isolated database integration and concurrency tests before proposing production rollout.

## 4. CI and repository governance

- The checked-in workflow `.github/workflows/taskpula-audit-tests.yml` runs JavaScript syntax checks, Python contract tests, a Deno check for the banner tracking Edge Function, and whitespace validation.
- The workflow documentation correctly states that these are preflight checks, not PostgreSQL integration tests.
- The main-branch contract test uses `skipUnless` for the proposed audit migration. Because that migration is not on `main`, the security-migration contract class is skipped on the current production branch.
- The repository branch metadata reports that `main` is not protected and has no required status checks configured.
- No push workflow run was returned for the reviewed production commit or the reviewed PR #6 head commit in the queried run records. This is not proof that no other CI activity exists; confirm in the Actions UI before release.

**Recommendation:** Add required pull-request checks and branch protection only after confirming the workflow is stable and required checks report reliably. Keep production credentials out of CI.

## 5. Production financial and security invariants

The following are release-blocking invariants:
1. Wallet balances remain derived from the existing transaction ledger.
2. Browser clients cannot insert, update, or delete wallet ledger entries.
3. Only authorized server-side review workflows can approve submissions and issue rewards.
4. Retried approvals cannot create duplicate credits.
5. Payout reservations and settlements cannot exceed available funds under concurrency.
6. Campaign reward commitments cannot exceed confirmed sponsor funding.
7. Unconfirmed pledges are not spendable campaign funds.
8. Member evidence remains private and owner/staff access remains enforced.
9. Admin-only actions remain protected by server-side authorization, not hidden UI controls.
10. Watch & Earn and paid banner tracking remain separate products with separate budgets and anti-replay controls.

No production changes to these controls are authorized by this audit document.

## 6. Database testing blocker

The existing database-baseline inventory states that the repository does not yet contain a complete clean schema snapshot or a ready-to-reset local Supabase configuration. Current `main` has no `supabase/config.toml`; its `supabase/` directory contains Edge Functions and 17 incremental SQL migration files. Those migrations are not a valid empty-database baseline by themselves.
- The checked-in GitHub Actions workflow runs static/runtime checks only. It has no PostgreSQL service container, no Supabase local stack, and no SQL migration-application step.
- The workflow's push trigger is limited to `chore/taskpula-ci-infrastructure`; pull requests targeting `main` and manual dispatch are also configured.
- The migration contract test is deliberately skipped unless the proposed PR #6 migration file exists. It is a source-text contract test, not a database integration test.

Required next step:
- Produce a reviewed schema-only baseline without application rows, auth users, secrets, or storage objects.
- Build an isolated disposable database fixture with the required Supabase role/schema stubs.
- Apply migrations and test member, staff/admin, and service-role behavior.
- Add rollback/recovery documentation and concurrency tests.
- Keep all automated testing disconnected from production.

## 7. Phase 1 decisions

| Area | Decision |
|---|---|
| Current `main` | Preserve; no direct changes |
| PR #2 | Do not merge; redesign against current main |
| PR #6 | Do not merge/apply; fix SQL and test in isolation |
| Wallet and payouts | Freeze production behavior during refurbishment |
| Supabase migrations | Review and stage only |
| UI implementation | Start on a fresh branch from current main |
| CI | Strengthen after baseline tests are reproducible |
| Production deployment | Separate explicit release approval |

## 8. Phase 1 exit criteria

- [ ] Confirm live Supabase schema and migration history without exporting customer data.
- [ ] Resolve the schema-only baseline blocker.
- [ ] Correct and statically validate PR #6 migration syntax.
- [ ] Verify trigger/function bindings against the actual schema.
- [ ] Establish repeatable isolated PostgreSQL/Supabase tests.
- [ ] Reconcile design work with the current homepage and approved brand direction.
- [ ] Establish required CI checks before production merge.

**Audit conclusion:** TaskPula has a meaningful application and security foundation, but the two open drafts are not safe merge candidates in their current state. The next implementation work should start from current `main`, use a fresh feature branch, and preserve all production financial controls.


## 9. Read-only live Supabase verification

The connected Supabase project currently named **EarnLoop BW** matches the TaskPula schema and is ACTIVE_HEALTHY. Inspection was limited to schema metadata, migration history, function definitions/ACLs, trigger definitions, Edge Function metadata, and security advisor output. No application rows or authentication records were queried or exported.

### Confirmed live schema facts
- The database reports PostgreSQL 17.
- Current catalog counts: 26 public base tables (all 26 have RLS enabled; zero public base tables are RLS-disabled), 17 public functions, 58 public RLS policies, 27 non-internal triggers attached to public tables, 41 non-internal triggers across non-system schemas, 138 functions across non-system schemas, and no public views/materialized views.
- Installed extensions: `pg_stat_statements`, `pgcrypto`, `plpgsql`, `supabase_vault`, and `uuid-ossp`.
- Non-system schemas present: `auth`, `extensions`, `graphql`, `graphql_public`, `private`, `public`, `realtime`, `storage`, `supabase_migrations`, and `vault`. A disposable baseline therefore needs deliberate Supabase auth/storage/role stubs or a local Supabase stack; plain PostgreSQL alone will not reproduce the platform environment.
- The older `docs/database-test-baseline-inventory.md` reports 66 public triggers and 18 repository migration files. The current read-only catalog query counts 27 non-internal public-table triggers, and the current `main` migration directory contains 17 SQL files. Treat those older inventory figures as stale until that source document is reconciled.
- The live migration history contains 33 applied records; `main` contains 17 checked-in SQL migration files.
- Comparison by migration version and name found 8 exact version-and-name matches, 5 same-name records with different version timestamps, 20 live records with no same-named file on `main`, and 4 repository files with no same-named live record.
- This is not a simple count mismatch: the live history includes migrations whose SQL is not present under the same name in the current repository, while several checked-in migrations are not represented under their checked-in names in the live history. Some may have been superseded, consolidated, renamed, or applied outside the checked-in chain; that cannot be inferred safely from names alone.
- Do not mark these as 16 missing migrations or fabricate replacement files. Reconciliation requires comparing the actual live schema and function definitions with every relevant migration's SQL, then recording an explicit mapping for exact, renamed, superseded, and absent changes.
- A replay of the current migration folder is not an established safe rebuild path.
- The live schema has the campaign-funding and campaign-activation triggers bound to their existing private trigger functions.
- The task-submission trigger is bound to `private.validate_submission()`.
- The current task/campaign funding trigger only sums active task budgets; the proposed PR #6 function expands the commitment calculation to Tasks, Research, and Digital Growth. This is a material business-rule change and must be validated against the existing campaign data model and staged test cases.
- Both Edge Functions are deployed and active. `taskpula-banner-track` currently has JWT verification disabled; the deployed handler therefore needs its own service-role-only trust boundary. The repository PR proposes a service-role-backed tracking handler; do not deploy it until its endpoint, caller and event-validation model are tested.

### Security advisor interpretation
- The current Security Advisor returned **zero critical findings**.
- It returned warnings for leaked-password protection being disabled and six `SECURITY DEFINER` functions executable by the authenticated role.
- The six functions inspected have empty search paths and explicit in-function staff/admin checks where appropriate. `request_wallet_payout` is intentionally member-callable but checks `auth.uid()` and derives the requester from the session. The advisor warnings therefore require function-by-function authorization review; they are not, by themselves, proof that an unauthorized user can perform privileged actions.
- Enable leaked-password protection through the Supabase Auth security settings after a controlled review of its impact on signup and password reset. This is a security configuration change and should be recorded separately from the UI work.

### Trigger clarification for PR #6
The live database confirms that the existing campaign funding, campaign activation and task submission triggers are already bound to the functions whose bodies PR #6 proposes to replace. The proposed migration does not need to recreate those specific triggers merely to replace their function definitions. The new Research and Digital Growth triggers in PR #6 are separate additions and must be tested. This live verification supersedes the earlier provisional note that trigger bindings needed confirmation.



### Deployed Edge Function review
- `taskpula-banner-track` is deployed ACTIVE at version 1 with `verify_jwt=false`. Its current implementation accepts impression/click requests, hashes the forwarded client address and user-agent with plain SHA-256, and calls the service-role-only database RPC. It does not currently enforce a minimum visible dwell duration or use an HMAC keyed by a server secret. The deployed code prefers the `x-forwarded-for` header, which requires a trusted-proxy review before using it as a visitor identity source.
- `taskpula-watch-earn` is deployed ACTIVE at version 2 with `verify_jwt=true`. It also validates the bearer session with `auth.getUser()` before using the service role to call the Watch & Earn RPCs.
- The proposed PR #6 banner handler adds HMAC-based visitor pseudonymisation and a reported viewability-duration threshold. The HMAC is a useful integrity improvement for server-generated visitor hashes, but a duration supplied by the browser remains a client assertion. Treat it as a basic measurement filter, not cryptographic proof that a real person viewed the ad. Stronger verification would require carefully designed server-observed or independently attested signals without collecting unnecessary personal data.



### Migration-history reconciliation detail (read-only, 5 December 2026)

| Comparison | Count |
|---|---:|
| Live migration records | 33 |
| SQL files on `main` | 17 |
| Exact version + name matches | 8 |
| Same name, different version timestamp | 5 |
| Live records without a same-named repository file | 20 |
| Repository files without a same-named live record | 4 |

The counts overlap by definition: the 5 same-name/different-version records are included in the 20 live records without an exact same-named versioned file. The 4 repository-only names are not evidence that their SQL was never applied; a migration may have been renamed or folded into another migration. Conversely, the 20 live-only names are not automatically evidence of missing source files if later checked-in migrations superseded or consolidated them.

**Safe reconciliation procedure:**
1. Preserve the live migration-history list as a read-only reference.
2. Build a migration ledger mapping each live record to an exact repository file, a renamed/superseded file, or an unresolved item.
3. Compare the resulting live schema, policies, functions, triggers, grants, extensions, and storage configuration with the SQL effects represented in the repository.
4. Resolve every unresolved item from reviewed SQL or schema evidence; do not reconstruct from migration names alone.
5. Build and test a clean schema-only fixture separately. Do not reset, rebase, or apply migrations to production as part of this exercise.

**Current disposition:** migration reconciliation remains open. No SQL was applied and no production database objects were changed during this comparison.


## 10. Isolated database baseline capture runbook

Added `docs/database-baseline-capture-runbook.md` to this audit branch. It defines a local-only procedure using the Supabase CLI's schema-only database dump and a local Supabase stack.

The documented approach deliberately:
- Exports only custom schema definitions from `public` and `private`; no application rows, auth users, wallet entries, payout records, storage objects, or custom roles are exported.
- Keeps the generated schema dump outside the public repository because internal function and policy definitions should not be published as a schema snapshot.
- Uses the local Supabase stack for platform schemas and standard roles, then restores the schema snapshot into loopback Postgres.
- Applies candidate migrations only to the local database and requires the local target to be verified before running SQL.
- Explicitly prohibits remote reset, remote push, and production migration commands.

This is a documented execution path, not yet an executed test. It requires a developer workstation with Docker, Supabase CLI, and PostgreSQL client tools. No production credentials should be shared in chat or committed to GitHub. The schema snapshot must be deleted from the workstation after testing if no longer needed.

The Supabase CLI reference confirms that `db dump` defaults to schema-only output, excludes Supabase-managed schemas, and omits custom roles; the local development guide documents the local stack workflow. See the runbook references for current documentation links.

**Phase 1 status:** the safe procedure is now documented. The actual local export, restore, PR #6 migration application, and automated authorization/concurrency tests remain outstanding until the developer workstation is available.
