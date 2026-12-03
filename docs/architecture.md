# Architecture

```mermaid
flowchart LR
  HR[HR Manager<br/>browser] --> UI

  subgraph Frontend [Angular 22 SPA]
    UI[Employees page<br/>Insights page] --> SVC[EmployeeService<br/>InsightsService]
  end

  SVC -- "JSON /api/v1" --> NGINX[nginx<br/>static + /api proxy]
  NGINX --> RAILS

  subgraph Backend [Rails 8 API]
    RAILS[Controllers] --> Q[EmployeeQuery]
    RAILS --> I[SalaryInsights]
    Q --> M[(Employee model)]
    I --> M
    SEED[EmployeeSeeder<br/>insert_all batches] --> M
  end

  M --> DB[(SQLite<br/>indexed on country+job_title)]
```

## Request flow: "average salary for a job title in a country"

1. HR picks a country on the Insights page → `GET /insights/country?country=India`.
2. `SalaryInsights#country` runs one aggregate query
   (`COUNT/MIN/MAX/AVG/SUM`), two `GROUP BY` queries (job title, department)
   and one sorted `pluck` for percentiles — all served by the
   `(country, job_title)` index.
3. HR picks a job title → `GET /insights/job_title?country=India&job_title=…`
   returns the title's stats plus its % difference from the country average.

## Why these boundaries

- **Controllers** only parse params and pick a status code.
- **`EmployeeQuery`** owns list semantics (filters, whitelisted sort, stable
  pagination) so they're testable without HTTP.
- **`SalaryInsights`** owns all maths; it accepts a relation, so it can later be
  scoped (e.g. to a department an HR partner owns) without changes.
- **`EmployeeSeeder`** is a plain object with injectable count, seed, batch
  size and name files → fast, deterministic tests.
- **Frontend** keeps HTTP in `core/` services; components hold UI state in
  signals and cancel stale requests with `switchMap`.
