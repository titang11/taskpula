# TaskPula isolated database baseline capture runbook

**Purpose:** create a disposable local test database from a schema-only snapshot, then test proposed migrations without modifying the live Supabase project.

## Non-negotiable safety rules

- This procedure is for a developer workstation with Docker, Git, Supabase CLI, and PostgreSQL client tools installed.
- Never run `supabase db reset --remote`, `supabase db push --remote`, or any migration command targeting the live project.
- Do not copy production application rows, auth users, wallet entries, payout requests, campaign funding records, storage objects, API keys, or service-role secrets.
- Do not commit the generated schema dump to this public GitHub repository. It contains internal schema and function definitions. Keep it in a private local scratch directory and delete it when testing is complete.
- The remote dump command is read-only, but it does require a database connection credential. Enter it only into the local CLI prompt; never paste it into chat, a source file, a command-line argument, or GitHub Actions.
- Confirm the CLI's printed `Target:` line names the intended TaskPula project before continuing. Stop if it identifies any other target.

## Why this approach

The live project is on PostgreSQL 17 and has Supabase-managed schemas and roles. A plain PostgreSQL container is not a sufficiently faithful test target. A local Supabase stack supplies the platform schemas/roles; a schema-only dump supplies TaskPula's custom application schema.

The current live migration history does not match the checked-in migration chain, so do **not** use the current incremental migration folder as an empty-database rebuild sequence. Restore the current custom schema first, then apply one proposed migration at a time.

## 1. Prepare a private scratch workspace

Use a new directory outside the repository. The example below uses a Unix-like shell:

```sh
mkdir -p ~/taskpula-db-lab
cd ~/taskpula-db-lab
supabase init
```

Install Docker Desktop (or a compatible Docker Engine), Supabase CLI, and PostgreSQL client tools before continuing. Keep this workspace separate from the public GitHub checkout.

## 2. Export the live custom schema only

Link the CLI to the intended project. Supabase CLI may prompt for the database password:

```sh
supabase link --project-ref vmzsjkoandjqlzjvckqj
supabase db dump --remote --schema public,private --file ./taskpula-schema-only.sql
```

The default `db dump` is schema-only: it does not include application rows or custom roles. Supabase CLI excludes platform-managed schemas such as `auth` and `storage`, and extension-managed schemas. The local Supabase stack supplies its own platform schemas and standard API roles.

Do not add `--data-only` or `--role-only`. Do not put a database password in the command. Check the reported target and stop if it is not the intended project.

## 3. Start a clean local Supabase stack

Still inside the scratch workspace:

```sh
supabase start
supabase status
```

This starts local containers only. It does not deploy or change the remote project.

## 4. Restore the schema dump into local Postgres

Use the local database host/port/password printed by `supabase status`. The default local database port is commonly 54322 and the default local database password is commonly `postgres`; verify rather than assume:

```sh
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 \
  -f ./taskpula-schema-only.sql
```

If the local status output reports different connection details, use those instead. This command targets the local stack. Confirm the host is loopback (127.0.0.1 or localhost), never the hosted database.

If restore reports missing extension or role dependencies, stop and document them. Do not work around errors by weakening grants, disabling RLS, or editing the production project.

## 5. Apply a proposed migration locally only

Copy the exact candidate migration from its review branch into the scratch workspace. For PR #6, the candidate is:

`20261127190000_taskpula_audit_financial_integrity_and_viewability.sql`

Then apply it to the local database only:

```sh
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 \
  -f ./20261127190000_taskpula_audit_financial_integrity_and_viewability.sql
```

A non-zero exit status is a test failure. Preserve the complete local error output for debugging. Do not retry against a remote URL.

## 6. Required test suite before any production proposal

At minimum, add automated tests for:

- SQL migration parse/application on PostgreSQL 17.
- Member, staff/admin, and service-role allowed/denied authorization paths.
- Wallet ledger immutability from browser roles.
- Duplicate approval/idempotency and concurrent approval behavior.
- Concurrent payout reservation/settlement and non-negative balances.
- Confirmed-funding and multi-department budget invariants.
- Participant caps and concurrent submission behavior.
- Banner event deduplication, caller authorization, and client-reported viewability limitations.
- Trigger bindings and function grants after the migration.

Use synthetic local test accounts and synthetic records only. The test suite must fail closed if the database target is not localhost.

## 7. Cleanup

When finished:

```sh
supabase stop
```

Delete the local schema dump and any scratch copies when they are no longer needed. Do not upload them to the public repository.

## Important limitations

- A schema-only dump is a snapshot of current custom schema objects, not proof that the 33 historical migration files have been reconciled.
- The dump excludes Supabase-managed schemas and custom roles. Local Supabase supplies standard platform objects, but any project-specific custom roles or external integrations must be identified and reproduced safely.
- Restoring a live schema snapshot is a test fixture, not a clean historical migration replay. The migration ledger and source-to-live reconciliation remain separate work.
- No production migration, Edge Function deployment, wallet/payout change, or security configuration change is authorized by this runbook.

## References

- Supabase CLI `db dump` documents that the default dump is schema-only, excludes Supabase-managed schemas, and omits custom roles: https://supabase.com/docs/reference/cli/global-flags
- Supabase local development workflow and local reset behavior: https://supabase.com/docs/guides/local-development/cli-workflows
