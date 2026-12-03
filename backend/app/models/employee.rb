class Employee < ApplicationRecord
  EMPLOYMENT_TYPES = %w[full_time part_time contract].freeze

  # Upper bound guards against fat-finger input (e.g. an extra zero or two).
  MAX_SALARY = 10_000_000

  normalizes :email, with: ->(email) { email.strip.downcase }
  normalizes :full_name, :job_title, :department, :country, with: ->(value) { value.squish }

  validates :full_name, presence: true, length: { maximum: 150 }
  validates :email, presence: true,
                    length: { maximum: 255 },
                    format: { with: URI::MailTo::EMAIL_REGEXP },
                    uniqueness: { case_sensitive: false }
  validates :job_title, :department, :country, presence: true, length: { maximum: 100 }
  validates :salary, presence: true,
                     numericality: { greater_than: 0, less_than_or_equal_to: MAX_SALARY }
  validates :employment_type, inclusion: { in: EMPLOYMENT_TYPES }
  validates :hire_date, presence: true
  validate :hire_date_not_in_future

  scope :in_country, ->(country) { where(country: country) }

  private

  def hire_date_not_in_future
    return if hire_date.blank? || hire_date <= Date.current

    errors.add(:hire_date, "can't be in the future")
  end
end
