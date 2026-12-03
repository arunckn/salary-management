# Salary analytics for the HR dashboard.
#
# Count/min/max/avg/sum are computed in SQL with GROUP BY so they scale with the
# database, not with Ruby memory. Percentiles (median, p25, p75) need ordered
# values; we pluck one scoped, sorted column (at most ~10k floats) and
# interpolate in Ruby, which stays portable across SQLite and Postgres.
class SalaryInsights
  AGGREGATES = [
    Arel.sql("COUNT(*)"),
    Arel.sql("MIN(salary)"),
    Arel.sql("MAX(salary)"),
    Arel.sql("AVG(salary)"),
    Arel.sql("SUM(salary)")
  ].freeze

  def initialize(relation = Employee.all)
    @relation = relation
  end

  def overview
    summary = summarize(relation)

    summary.merge(
      median: percentile(sorted_salaries(relation), 50),
      country_count: relation.distinct.count(:country),
      countries: grouped(relation, :country).sort_by { |row| [ -row[:headcount], row[:country] ] }
    )
  end

  # Returns nil when the country has no employees so callers can 404.
  def country(country)
    scope = relation.where(country: country)
    salaries = sorted_salaries(scope)
    return nil if salaries.empty?

    summarize(scope).merge(
      country: country,
      median: percentile(salaries, 50),
      p25: percentile(salaries, 25),
      p75: percentile(salaries, 75),
      by_job_title: highest_paid_first(grouped(scope, :job_title), :job_title),
      by_department: highest_paid_first(grouped(scope, :department), :department)
    )
  end

  def job_title(country:, job_title:)
    country_scope = relation.where(country: country)
    scope = country_scope.where(job_title: job_title)
    salaries = sorted_salaries(scope)
    return nil if salaries.empty?

    stats = summarize(scope)
    country_average = round(country_scope.average(:salary))

    stats.merge(
      country: country,
      job_title: job_title,
      median: percentile(salaries, 50),
      country_average: country_average,
      difference_from_country_average_pct: pct_difference(stats[:average], country_average)
    )
  end

  # Linear interpolation between closest ranks (same method as Excel PERCENTILE.INC).
  def self.percentile(sorted_values, pct)
    return nil if sorted_values.empty?
    return sorted_values.first.to_f.round(2) if sorted_values.size == 1

    rank = (pct / 100.0) * (sorted_values.size - 1)
    lower = sorted_values[rank.floor]
    upper = sorted_values[rank.ceil]
    (lower + (upper - lower) * (rank - rank.floor)).to_f.round(2)
  end

  private

  attr_reader :relation

  def summarize(scope)
    count, min, max, avg, sum = scope.pick(*AGGREGATES)

    {
      headcount: count.to_i,
      min: round(min),
      max: round(max),
      average: round(avg),
      total_payroll: round(sum) || 0.0
    }
  end

  def grouped(scope, column)
    scope.group(column).pluck(column, *AGGREGATES).map do |key, count, min, max, avg, sum|
      {
        column => key,
        headcount: count.to_i,
        min: round(min),
        max: round(max),
        average: round(avg),
        total_payroll: round(sum)
      }
    end
  end

  # Name breaks ties so the order is deterministic.
  def highest_paid_first(rows, column)
    rows.sort_by { |row| [ -row[:average], row[column] ] }
  end

  def sorted_salaries(scope)
    scope.order(:salary).pluck(:salary).map(&:to_f)
  end

  def percentile(sorted_values, pct)
    self.class.percentile(sorted_values, pct)
  end

  def pct_difference(value, baseline)
    return nil if value.nil? || baseline.nil? || baseline.zero?

    (((value - baseline) / baseline) * 100).round(1)
  end

  def round(value)
    value&.to_f&.round(2)
  end
end
