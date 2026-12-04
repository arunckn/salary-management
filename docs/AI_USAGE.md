# How AI was used

The solution was built with an agentic AI assistant (Claude) working from the
assessment brief. The human role was to set direction, choose the stack and
review; the agent planned, wrote code and ran checks.

## Workflow

1. **Plan first.** The brief was turned into `docs/PLAN.md` (data model, API,
   metric choices, seed strategy) before any code, and committed on its own.
2. **Small, reviewable steps.** Each commit is one layer: skeleton → model →
   CRUD API → insights → seeder → UI scaffold → services → employees UI →
   insights UI → docs/deploy.
3. **Tests alongside code**, not after: every service and endpoint has specs
   written in the same commit.
4. **Verify, don't trust.** Generated code was compiled/run wherever the
   environment allowed:
   - Angular: `ng build` and `ng test` (39 tests) were run and pass.
   - Seeder: row generation was exercised in plain Ruby for 10k rows to check
     speed (~70 ms), email uniqueness and validity, and country distribution.
     This caught a real bug — name files containing non-ASCII names
     (`Müller`, `Chloé`) failed to read without an explicit UTF-8 encoding.
   - Backend: the full RSpec suite (60 examples) passes, repeated with random
     ordering; every endpoint was smoke-tested against a server with 10k
     seeded rows; the seed was timed at ~1.1 s for 10,000 employees.
   - The UI was screenshotted against the live API.

   Running for real surfaced three issues that reading the code did not:
   1. `db:prepare` seeds a freshly created database, so 10k rows leaked into
      the test DB → `db/seeds.rb` now skips the test environment.
   2. Bundler resolved `json` 3.x, which removed the `quirks_mode` option that
      ActiveSupport 8.0 still passes → pinned `json ~> 2.10`.
   3. Icons and Roboto were loaded from Google Fonts and broke on restricted
      networks → fonts are now bundled via npm.

## Example prompts

- "Read the assessment PDF and produce a plan: domain model, API, which salary
  metrics an HR manager actually needs beyond min/max/avg, and how to make a
  10k-row seed fast."
- "Implement `SalaryInsights` with aggregates in SQL and percentiles in Ruby;
  make the job-title ordering deterministic on ties; write specs with
  hand-computed expected values."
- "Build the Angular employee list with server-side sort/paging, a 300 ms
  debounced search and cancellation of stale requests; test it with
  HttpTestingController."

## Where human judgement mattered

- Choosing **median and IQR** over more averages (averages are skewed by a few
  senior salaries).
- Normalising currency to USD rather than averaging mixed currencies.
- Whitelisting sort columns and escaping `LIKE` wildcards (SQLite needs an
  explicit `ESCAPE` clause — a subtle portability issue).
- Keeping the dependency list short (no serializer or pagination gems).
