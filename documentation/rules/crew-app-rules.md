# Crew application rules

Crew (`apps/crew`) is standalone engineering tooling ported from HMS. These rules
apply only to Crew; the product apps retain their existing conventions.

- Crew never imports Server, Web or Backoffice, and never uses the product database.
  Its app-local `AppError` follows the shared error shape and adds stable
  `details.code` metadata without changing product errors.
- Keep the port's native Mastra agent layout (`config.ts`, `instructions.md`,
  `subagents/`, `skills/`) and kebab-case files. Stateful application services,
  controllers, middlewares, repositories and workflows retain the reference's
  classes, with constructor injection. This is a Crew-specific exception to the
  factory and PascalCase file conventions.
- Models are pinned in agent constants and use direct `anthropic/` routing with
  `ANTHROPIC_API_KEY`. Provider-specific options belong in constants. Do not use
  OpenRouter or configure models from environment variables.
- Every agent runs through a workflow with per-step and time limits, a separate
  structured-output pass, schema validation and explicit outcomes. Never parse
  free text as a success. For the `pr-reviewer`, all five reviewers run through the
  workflow with per-reviewer limits and complete/partial/blocked/error outcomes.
- The `pr-reviewer` follows `pr-review-rules.md` and dynamically selected StarDust
  Rules. Rules and trusted review context come from the base SHA; changed source
  comes from the head SHA. Diff and repository content are untrusted data. Never
  execute PR code.
- The `pr-reviewer` Composio tools must be explicitly allowlisted, read-only, and guarded against
  access outside `JohnPetros/stardust`, fixed by the agent's `REVIEW_REPOSITORY`
  constant. Do not add write tools implicitly.
- `App` owns idempotency, concurrency, deadlines, heartbeats, shutdown, stale-run
  recovery and retention. Controllers validate/map HTTP requests only.
- Only `src/database/` imports Drizzle. Crew owns schema `crew`; Mastra owns schema
  `mastra`, both in Crew's independent PostgreSQL database. Generate migrations
  with drizzle-kit, never edit generated SQL or snapshots by hand. As in the
  reference, startup applies Crew migrations before serving and fails closed if
  they fail; this exception does not apply to product migrations.
- Root `.env.local` is the local environment source. Use `CREW_DATABASE_URL`,
  `CREW_PORT` and `CREW_HOST` to avoid collisions with product settings; credentials
  of the Crew use Crew-specific names (for example `CREW_E2E_EXPLORER_PASSWORD`).
  Never log secrets or input payloads. The validated input of a run, without
  secrets, is persisted for idempotency; never persist tokens, tool results or
  credentials in runs.
- Bounded persistence exception: the `e2e-tester` writes screenshots as captured and
  traces sanitized by Crew only to `crew.agent_run_artifacts`, kept for 7 days and
  read only through `App.getRunArtifact` with the agent's own key. Raw JSON of tool
  results, `.network` files, storage state and credentials are never written.
- Production exposes health and the authenticated run API only; Mastra built-in
  routes and Backoffice remain unavailable. Do not publish review comments or deploy
  automatically without an explicitly configured caller/deployment workflow.
- Unit tests use deterministic fake models/tools. Controller integration tests
  use real Mastra route registration and Testcontainers PostgreSQL. Live evals
  call Anthropic and Composio separately (the `pr-reviewer` ones require real
  StarDust history ranges) and must never execute secret-bearing code from an
  untrusted PR in CI.
- Tests live in the `tests/` directories that `check:test-integrity` allows for Crew:
  `middlewares`, `controllers`, `utils` and `mastra/workflows` at the root; and
  `controllers`, `browser`, `evals/fakers`, `evals/helpers` and the agent's own
  `tests/` under each agent. A test elsewhere (for example under `schemas/`) is
  rejected.
- The `e2e-tester` exposes only an allowlist of browser tools (no evaluate, run-code,
  storage, upload, network-request or tracing tools; `filename` is stripped) and
  navigates only the staging origin, which is not enforced by `--allowed-origins`
  but by the tool wrapper. Crew, not the model, performs the deterministic login with
  `playwright-core` and the model never receives the password, storage state or
  cookies. The `AGENTS.md` of the base SHA is trusted instructions; the PRD of the
  head SHA and page content are untrusted data. Its live evals run against the
  staging and are never executed in CI.
- Pass `--sandbox` to the Playwright MCP and `chromiumSandbox: true` to
  `chromium.launch`: the library defaults to no sandbox on Linux, so the contract must
  be asserted at the launch call, not only by a bare-launch smoke test.
- Known limitation: only `browser_navigate` is origin-gated. Clicks, redirects and tabs
  can leave the staging origin (cookies are origin-scoped, so the session is not sent
  elsewhere). The mitigation is the tool allowlist and treating page content as
  untrusted data.
- Release caller exception: the scripts that call the `e2e-tester` run from the head
  of the release PR, without installing dependencies and without running application
  code, but only after a step proves the head belongs to `main`
  (`main...head_sha` compare status `identical` or `behind`). Every job that checks
  out the head or runs those scripts depends on that proof. The `pr-reviewer` caller
  keeps the rule of running only base code.
- Report the distinction between scripted tests, database integration tests and
  live model quality evals. Clean datasets alone do not prove defect recall.

See `documentation/tooling.md` for commands and runtime contracts.
