# Salary Management — Plan & Design Notes

## Problem

An HR Manager at a 10,000-person organization needs to:

1. Manage employees (add / view / update / delete) through a UI.
2. Understand salaries: min / max / average per country, average per job title
   within a country, plus other metrics that help them make pay decisions.

The tool should be minimal but genuinely usable, and engineers should be able
to reseed 10,000 employees quickly and often.

## Stack

| Layer     | Choice                                  | Why |
|-----------|-----------------------------------------|-----|
| Backend   | Ruby on Rails 8 (API-only)              | Matches the JD; conventions keep the code small and readable. |
| Database  | SQLite                                  | Zero-ops, more than fast enough for 10k rows; aggregates run in SQL. Swappable for Postgres via `database.yml`. |
| Frontend  | Angular 22 (standalone components, signals) + Angular Material | Requested stack; Material gives accessible tables, dialogs, forms and paginator out of the box. |
| Tests     | RSpec + FactoryBot (backend), Vitest via Angular CLI (frontend) | Fast, deterministic unit and request specs. |

> The brief lists React/Next for the UI; this solution intentionally uses
> Angular as requested by the candidate's target stack. The API is UI-agnostic.

## Domain model

`employees`

| Column           | Type          | Notes |
|------------------|---------------|-------|
| full_name        | string, req.  | Indexed for search. |
| email            | string, req.  | Unique (case-insensitive). Natural identifier HR uses. |
| job_title        | string, req.  | |
| department       | string, req.  | Lets HR slice pay by function. |
| country          | string, req.  | Stored as display name for simplicity. |
| salary           | decimal(12,2) | Annual gross salary, **normalised to USD**. Must be > 0. |
| employment_type  | string        | `full_time`, `part_time`, `contract`. |
| hire_date        | date          | Enables tenure metrics; cannot be in the future. |

Indexes: `email` (unique), `country`, `[country, job_title]`, `department`,
`full_name`. The composite index directly serves the "average salary for a job
title in a country" query.

**Currency trade-off:** storing everything in one currency keeps every
aggregate meaningful (averaging INR with USD is nonsense). A real system would
store local currency + an FX table; that is out of scope and noted as a
follow-up.

## API (JSON, `/api/v1`)

| Method | Path                         | Purpose |
|--------|------------------------------|---------|
| GET    | `/employees`                 | Paginated list. `q`, `country`, `job_title`, `department`, `sort`, `direction`, `page`, `per_page`. |
| GET    | `/employees/:id`             | One employee. |
| POST   | `/employees`                 | Create. 422 with field errors on invalid input. |
| PATCH  | `/employees/:id`             | Update. |
| DELETE | `/employees/:id`             | Delete. |
| GET    | `/insights/overview`         | Org-wide headcount, payroll, avg/median, per-country summary. |
| GET    | `/insights/country?country=` | Min/max/avg/median/p25/p75 for a country, plus breakdown by job title and department. |
| GET    | `/insights/job_title?country=&job_title=` | Stats for a job title in a country, compared to the country average. |
| GET    | `/lookups`                   | Distinct countries, job titles, departments for filters/forms. |

Design decisions:

- **Server-side pagination, filtering and sorting.** Never ship 10k rows to the
  browser. Sort columns are whitelisted to avoid SQL injection.
- **Aggregates in SQL** (`MIN/MAX/AVG/COUNT ... GROUP BY`). Percentiles
  (median, p25, p75) are computed in Ruby from a single sorted `pluck` scoped to
  one country — at most ~10k floats, which is trivial, and portable across
  SQLite/Postgres.
- **Service objects** (`SalaryInsights`, `EmployeeSeeder`, `EmployeeQuery`)
  keep controllers thin and make the logic unit-testable.

## Insights chosen for the HR persona

Required: min / max / avg per country; avg per job title in a country.

Added because they answer real HR questions:

- **Median and interquartile range (p25–p75)** — averages are skewed by a few
  executives; the median is what a "typical" employee earns.
- **Headcount** next to every average — an average of 2 people is not a benchmark.
- **Job title vs. country average (% difference)** — quick check whether a role
  is paid above or below the local norm.
- **Department breakdown** within a country — payroll budgeting.
- **Total annual payroll** org-wide and per country — budget planning.

## Seeding performance

Engineers reseed often, so the seed must be fast:

- Names are read once from `db/seed_data/first_names.txt` and `last_names.txt`.
- All rows are built in memory as plain hashes (no model instantiation, no
  validations, no callbacks).
- Rows are written with `insert_all` in batches of 2,000 inside a single
  transaction → a handful of SQL statements instead of 10,000.
- Existing rows are cleared with `delete_all` (single statement).
- A seeded `Random` makes the data deterministic, so demos and tests are
  reproducible.
- Emails are made unique by suffixing the row index — no uniqueness checks needed.

Expected runtime on a laptop: well under 2 seconds for 10k rows.

## Frontend structure

```
src/app/
  core/        models (TypeScript interfaces), API services
  employees/   list page (table, search, filters, paging), form dialog, confirm dialog
  insights/    dashboard: org overview, country drill-down, job title lookup
  shared/      formatting pipes
```

- Signals for local state; `HttpClient` services return Observables.
- Search input is debounced (300 ms) to avoid an API call per keystroke.
- Form validation mirrors server validation; server 422 errors are surfaced too.

## Out of scope / next steps

- Authentication & role-based access (HR-only).
- Audit log of salary changes (salary history table).
- Multi-currency with FX rates.
- CSV import/export.
- Charts library for distribution histograms.
