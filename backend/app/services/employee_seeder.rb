# Bulk-generates realistic employees for development and demos.
#
# Built for speed because engineers reseed often:
# * names are read once from text files;
# * rows are plain hashes: no model instantiation, validations or callbacks;
# * rows are written with `insert_all` in large batches inside one transaction,
#   so 10,000 employees take ~5 INSERT statements instead of 10,000;
# * a seeded Random makes every run produce identical data.
class EmployeeSeeder
  DEFAULT_COUNT = 10_000
  DEFAULT_BATCH_SIZE = 2_000
  DEFAULT_SEED = 42
  SEED_DATA_DIR = Rails.root.join("db/seed_data")
  EMAIL_DOMAIN = "acme.example".freeze

  # country => [headcount weight, pay multiplier relative to US]
  COUNTRIES = {
    "United States" => [ 22, 1.00 ],
    "India" => [ 20, 0.28 ],
    "United Kingdom" => [ 9, 0.80 ],
    "Germany" => [ 8, 0.82 ],
    "Canada" => [ 6, 0.78 ],
    "Brazil" => [ 5, 0.35 ],
    "Poland" => [ 5, 0.45 ],
    "Philippines" => [ 4, 0.22 ],
    "Australia" => [ 4, 0.80 ],
    "Singapore" => [ 4, 0.85 ],
    "Netherlands" => [ 4, 0.78 ],
    "France" => [ 3, 0.72 ],
    "Japan" => [ 3, 0.68 ],
    "Mexico" => [ 3, 0.33 ]
  }.freeze

  # [job title, department, US base salary, headcount weight]
  ROLES = [
    [ "Software Engineer", "Engineering", 120_000, 22 ],
    [ "Senior Software Engineer", "Engineering", 155_000, 12 ],
    [ "Staff Engineer", "Engineering", 195_000, 3 ],
    [ "Engineering Manager", "Engineering", 185_000, 3 ],
    [ "QA Engineer", "Engineering", 95_000, 6 ],
    [ "DevOps Engineer", "Engineering", 130_000, 4 ],
    [ "Data Scientist", "Data", 140_000, 4 ],
    [ "Data Analyst", "Data", 90_000, 5 ],
    [ "Product Manager", "Product", 145_000, 4 ],
    [ "Product Designer", "Design", 115_000, 4 ],
    [ "Sales Executive", "Sales", 85_000, 8 ],
    [ "Account Manager", "Sales", 95_000, 5 ],
    [ "Marketing Specialist", "Marketing", 75_000, 5 ],
    [ "Customer Support Specialist", "Customer Success", 55_000, 8 ],
    [ "HR Business Partner", "People", 90_000, 2 ],
    [ "Recruiter", "People", 75_000, 2 ],
    [ "Financial Analyst", "Finance", 90_000, 3 ],
    [ "Accountant", "Finance", 75_000, 2 ],
    [ "Operations Manager", "Operations", 105_000, 2 ],
    [ "Director", "Leadership", 230_000, 1 ]
  ].freeze

  # [type, weight, salary factor]
  EMPLOYMENT_TYPES = [
    [ "full_time", 85, 1.0 ],
    [ "part_time", 8, 0.55 ],
    [ "contract", 7, 0.9 ]
  ].freeze

  MAX_TENURE_DAYS = 12 * 365

  def initialize(count: DEFAULT_COUNT,
                 batch_size: DEFAULT_BATCH_SIZE,
                 seed: DEFAULT_SEED,
                 first_names_path: SEED_DATA_DIR.join("first_names.txt"),
                 last_names_path: SEED_DATA_DIR.join("last_names.txt"),
                 today: Date.current)
    @count = count
    @batch_size = batch_size
    @random = Random.new(seed)
    @first_names = read_names(first_names_path)
    @last_names = read_names(last_names_path)
    @today = today
    @now = Time.current

    @country_picker = WeightedPicker.new(COUNTRIES.map { |name, (weight, multiplier)| [ [ name, multiplier ], weight ] })
    @role_picker = WeightedPicker.new(ROLES.map { |title, dept, base, weight| [ [ title, dept, base ], weight ] })
    @type_picker = WeightedPicker.new(EMPLOYMENT_TYPES.map { |type, weight, factor| [ [ type, factor ], weight ] })
  end

  # Replaces all employees with freshly generated ones. Returns the row count.
  def call
    rows = build_rows

    Employee.transaction do
      Employee.delete_all
      rows.each_slice(batch_size) { |batch| Employee.insert_all!(batch) }
    end

    rows.size
  end

  def build_rows
    Array.new(count) { |index| build_row(index) }
  end

  private

  attr_reader :count, :batch_size, :random, :first_names, :last_names, :today, :now

  def build_row(index)
    first = first_names[random.rand(first_names.size)]
    last = last_names[random.rand(last_names.size)]
    country, multiplier = @country_picker.pick(random)
    title, department, base = @role_picker.pick(random)
    employment_type, type_factor = @type_picker.pick(random)

    {
      full_name: "#{first} #{last}",
      email: email_for(first, last, index),
      job_title: title,
      department: department,
      country: country,
      salary: salary_for(base, multiplier, type_factor),
      employment_type: employment_type,
      hire_date: today - random.rand(MAX_TENURE_DAYS),
      created_at: now,
      updated_at: now
    }
  end

  # The index suffix guarantees uniqueness without any lookups.
  def email_for(first, last, index)
    local = "#{first}.#{last}".unicode_normalize(:nfkd).gsub(/[^\x00-\x7F]/, "").downcase.gsub(/[^a-z0-9.]/, "")
    "#{local}.#{index + 1}@#{EMAIL_DOMAIN}"
  end

  # ±20% spread around the role/country midpoint, rounded to the nearest 100.
  def salary_for(base, multiplier, type_factor)
    spread = 0.8 + (random.rand * 0.4)
    ((base * multiplier * type_factor * spread) / 100.0).round * 100
  end

  def read_names(path)
    names = File.readlines(path, chomp: true, encoding: "UTF-8").map(&:strip).reject(&:empty?)
    raise ArgumentError, "No names found in #{path}" if names.empty?

    names
  end

  # O(log n) weighted sampling via a cumulative-weight table and binary search.
  class WeightedPicker
    def initialize(weighted_values)
      @values = weighted_values.map(&:first)
      total = 0
      @cumulative = weighted_values.map { |(_, weight)| total += weight }
      @total = total
    end

    def pick(random)
      target = random.rand * @total
      @values[@cumulative.bsearch_index { |sum| sum > target }]
    end
  end
end
