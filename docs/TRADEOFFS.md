# Trade-offs & performance notes

| Decision | Alternative | Why |
|---|---|---|
| SQLite | Postgres | Zero setup for reviewers; 10k rows is tiny. Only `database.yml` changes to switch — all SQL used (`LIKE … ESCAPE`, aggregates) is portable. |
| Salaries normalised to USD | Local currency + FX table | Keeps every average meaningful and the scope minimal. Multi-currency is the first follow-up. |
| Percentiles in Ruby | SQL window functions | SQLite lacks `PERCENTILE_CONT`. One sorted pluck of ≤10k floats is ~ms and portable. With Postgres, move to `percentile_cont`. |
| Offset pagination | Keyset/cursor | Users jump to arbitrary pages and sort by any column; at 10k rows offset cost is negligible. Secondary sort on `id` keeps pages stable. |
| `LIKE '%term%'` search | FTS5 / pg_trgm | Fine at 10k rows (full scan is sub-ms). Would add FTS at 100k+. |
| Hand-written serializer | jbuilder / AMS | One resource; explicit hash is clearer and dependency-free. |
| Full-name column | first/last split | Brief asks for "full name"; one column handles mononyms and non-Western name order. |
| Angular Material | PrimeNG, custom | Accessible table, sort, paginator, dialog and autocomplete out of the box. |
| No auth | Devise / SSO | Out of scope for the exercise; would be the first production requirement given salary data sensitivity. Salaries are already filtered from logs. |

## Seed performance

| Approach | Statements for 10k rows | Notes |
|---|---|---|
| `Employee.create!` in a loop | 10,000 INSERTs + 10,000 uniqueness SELECTs | Validations + callbacks per row; tens of seconds. |
| `insert_all` in 2k batches, one transaction (**chosen**) | 1 DELETE + 5 INSERTs | Row generation ~70 ms; total ≈ 1 s. |

Determinism: a seeded `Random` (default 42) means the same command always
yields the same data, which makes demos and bug reports reproducible.
Emails are unique by construction (index suffix), so no lookups are needed.

## Next steps

1. Authentication + HR-only authorisation; audit log of salary changes.
2. Salary history table to show raises over time.
3. Multi-currency with stored FX rates.
4. CSV import/export for bulk updates.
5. Distribution histogram per country (chart library).
