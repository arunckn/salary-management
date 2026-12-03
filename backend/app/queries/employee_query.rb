# Filters, sorts and paginates employees for the list endpoint.
#
# Sort columns are whitelisted so user input never reaches ORDER BY directly.
class EmployeeQuery
  SORTABLE_COLUMNS = %w[full_name email job_title department country salary hire_date created_at].freeze
  DEFAULT_SORT = "full_name".freeze
  DEFAULT_PER_PAGE = 25
  MAX_PER_PAGE = 100

  Result = Struct.new(:records, :page, :per_page, :total, keyword_init: true) do
    def total_pages
      (total.to_f / per_page).ceil
    end
  end

  def initialize(params, relation: Employee.all)
    @params = params
    @relation = relation
  end

  def call
    scope = filtered
    total = scope.count
    records = scope.order(order_clause).offset((page - 1) * per_page).limit(per_page)

    Result.new(records: records, page: page, per_page: per_page, total: total)
  end

  private

  attr_reader :params, :relation

  def filtered
    scope = relation
    scope = scope.where(country: params[:country]) if params[:country].present?
    scope = scope.where(job_title: params[:job_title]) if params[:job_title].present?
    scope = scope.where(department: params[:department]) if params[:department].present?
    scope = search(scope, params[:q]) if params[:q].present?
    scope
  end

  def search(scope, term)
    pattern = "%#{Employee.sanitize_sql_like(term.strip.downcase)}%"
    # SQLite has no default LIKE escape character, so declare it explicitly
    # (sanitize_sql_like escapes with a backslash). Also valid on Postgres.
    scope.where(
      "LOWER(full_name) LIKE :p ESCAPE '\\' OR LOWER(email) LIKE :p ESCAPE '\\' " \
      "OR LOWER(job_title) LIKE :p ESCAPE '\\'",
      p: pattern
    )
  end

  def order_clause
    column = SORTABLE_COLUMNS.include?(params[:sort].to_s) ? params[:sort].to_s : DEFAULT_SORT
    direction = params[:direction].to_s.downcase == "desc" ? :desc : :asc
    # Secondary sort on id keeps pagination stable when values tie.
    { column => direction, id: :asc }
  end

  def page
    @page ||= [ params[:page].to_i, 1 ].max
  end

  def per_page
    @per_page ||= begin
      requested = params[:per_page].to_i
      requested.positive? ? [ requested, MAX_PER_PAGE ].min : DEFAULT_PER_PAGE
    end
  end
end
