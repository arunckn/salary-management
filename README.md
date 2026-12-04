# Salary Management

A minimal but complete salary management tool for an HR Manager in a
10,000-person organisation.

- **Backend:** Ruby on Rails 8 (API-only) + SQLite
- **Frontend:** Angular 22 + Angular Material
- **Tests:** RSpec (backend), Vitest via Angular CLI (frontend)

🎥 **Demo video:** [Watch on Google Drive](https://drive.google.com/file/d/16uC4RGpV09HmlIU1dIqmuSQdU4aZaj5s/view?usp=sharing)

## Features

**Employees**
- Server-side paginated, sortable table of all employees
- Debounced search by name, email or job title; filter by country and department
- Add / edit in a validated dialog (client and server validation, server
  errors shown on the right field), delete with confirmation

**Salary insights**
- Org overview: headcount, countries, annual payroll, average and median salary
- Pay by country: min / average / max / payroll for every country, with inline bars
- Country drill-down: min, max, average, **median**, **middle 50% (p25–p75)**,
  headcount, breakdown by job title and department
- Job title lookup: average salary for a job title in a country, with range,
  median and **% difference from the country average**

## Quick start

### With Docker

```bash
docker compose up --build
# open http://localhost:8080  (the API seeds 10,000 employees on first boot)
```

### Locally

Requirements: Ruby 3.3+, Node 22+.

```bash
# API → http://localhost:3000
cd backend
bin/setup               # bundle install, create DB, seed 10,000 employees
bin/rails server

# UI → http://localhost:4200 (proxies /api to :3000)
cd frontend
npm install
npm start
```

### Seeding

```bash
cd backend
bin/rails db:seed                   # 10,000 employees, deterministic (SEED=42)
COUNT=50000 SEED=7 bin/rails db:seed
```

Names are built from `db/seed_data/first_names.txt` × `last_names.txt`.
The seeder builds plain hashes and writes them with `insert_all` in batches of
2,000 inside one transaction — generating 10k rows takes ~70 ms in Ruby and the
whole seed runs in ~1.1 s (measured). See [docs/PLAN.md](docs/PLAN.md#seeding-performance).

## Tests

```bash
cd backend && bundle exec rspec          # models, queries, services, seeder, request specs
cd frontend && npx ng test --watch=false # services, helpers, components
```

CI runs both suites plus a 10k seed on every push (`.github/workflows/ci.yml`).

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/v1/employees` | `q`, `country`, `job_title`, `department`, `sort`, `direction`, `page`, `per_page` (≤100) |
| GET / POST / PATCH / DELETE | `/api/v1/employees/:id` | 422 returns `{ errors: { field: [messages] } }` |
| GET | `/api/v1/insights/overview` | Org totals + per-country summary |
| GET | `/api/v1/insights/country?country=India` | Min/max/avg/median/p25/p75 + by job title & department |
| GET | `/api/v1/insights/job_title?country=India&job_title=Data%20Analyst` | Stats + comparison to country average |
| GET | `/api/v1/lookups` | Distinct countries / job titles / departments |
| GET | `/up` | Health check |

## Project layout

```
backend/
  app/controllers/api/v1/   thin JSON controllers
  app/models/employee.rb    validations + normalisation
  app/queries/              EmployeeQuery: filter / search / sort / paginate
  app/services/             SalaryInsights, EmployeeSeeder
  app/serializers/          explicit JSON shape
  db/seed_data/             first_names.txt, last_names.txt
  spec/                     RSpec
frontend/src/app/
  core/                     models + HTTP services
  employees/                list page, form dialog, confirm dialog
  insights/                 dashboard
  shared/                   form helpers
docs/                       plan, architecture, trade-offs, AI usage
```

## Docs

- [docs/PLAN.md](docs/PLAN.md) — requirements breakdown, data model, API design, metric choices
- [docs/architecture.md](docs/architecture.md) — diagram and request flow
- [docs/TRADEOFFS.md](docs/TRADEOFFS.md) — decisions, performance notes, what's next
- [docs/AI_USAGE.md](docs/AI_USAGE.md) — how AI tools were used and verified
