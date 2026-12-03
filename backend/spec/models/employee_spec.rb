require "rails_helper"

RSpec.describe Employee, type: :model do
  subject(:employee) { build(:employee) }

  describe "validations" do
    it { is_expected.to be_valid }

    it { is_expected.to validate_presence_of(:full_name) }
    it { is_expected.to validate_presence_of(:email) }
    it { is_expected.to validate_presence_of(:job_title) }
    it { is_expected.to validate_presence_of(:department) }
    it { is_expected.to validate_presence_of(:country) }
    it { is_expected.to validate_presence_of(:salary) }
    it { is_expected.to validate_presence_of(:hire_date) }
    it { is_expected.to validate_inclusion_of(:employment_type).in_array(Employee::EMPLOYMENT_TYPES) }

    it "rejects a zero or negative salary" do
      employee.salary = 0
      expect(employee).not_to be_valid
      expect(employee.errors[:salary]).to include("must be greater than 0")
    end

    it "rejects a salary above the sanity ceiling" do
      employee.salary = Employee::MAX_SALARY + 1
      expect(employee).not_to be_valid
    end

    it "rejects a malformed email" do
      employee.email = "not-an-email"
      expect(employee).not_to be_valid
      expect(employee.errors[:email]).to be_present
    end

    it "enforces case-insensitive email uniqueness" do
      create(:employee, email: "jane@acme.test")
      employee.email = "JANE@acme.test"
      expect(employee).not_to be_valid
      expect(employee.errors[:email]).to include("has already been taken")
    end

    it "rejects a hire date in the future" do
      employee.hire_date = Date.current + 1
      expect(employee).not_to be_valid
      expect(employee.errors[:hire_date]).to include("can't be in the future")
    end
  end

  describe "normalization" do
    it "downcases and strips the email" do
      employee.email = "  Jane.Doe@ACME.test "
      expect(employee.email).to eq("jane.doe@acme.test")
    end

    it "squishes whitespace in text fields" do
      employee.full_name = "  Jane   Doe "
      employee.country = " India "
      expect(employee.full_name).to eq("Jane Doe")
      expect(employee.country).to eq("India")
    end
  end
end
