# Seeds 10,000 employees (override with COUNT=n). Safe to run repeatedly:
# existing employees are replaced in one transaction.
#
# Skipped in the test environment: `db:prepare` seeds a freshly created
# database, and specs expect an empty table.
return if Rails.env.test?

count = Integer(ENV.fetch("COUNT", EmployeeSeeder::DEFAULT_COUNT))
seed = Integer(ENV.fetch("SEED", EmployeeSeeder::DEFAULT_SEED))

started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
inserted = EmployeeSeeder.new(count: count, seed: seed).call
elapsed = Process.clock_gettime(Process::CLOCK_MONOTONIC) - started

puts format("Seeded %<count>d employees in %<seconds>.2fs", count: inserted, seconds: elapsed)
