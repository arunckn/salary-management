require "rails_helper"

RSpec.describe SalaryInsights do
  subject(:insights) { described_class.new }

  before do
    create(:employee, country: "India", job_title: "Engineer", department: "Engineering", salary: 30_000)
    create(:employee, country: "India", job_title: "Engineer", department: "Engineering", salary: 50_000)
    create(:employee, country: "India", job_title: "Designer", department: "Design", salary: 40_000)
    create(:employee, country: "India", job_title: "Manager", department: "Engineering", salary: 100_000)
    create(:employee, country: "Germany", job_title: "Engineer", department: "Engineering", salary: 80_000)
  end

  describe "#country" do
    let(:result) { insights.country("India") }

    it "returns min, max, average, headcount and payroll for the country" do
      expect(result).to include(
        country: "India",
        headcount: 4,
        min: 30_000.0,
        max: 100_000.0,
        average: 55_000.0,
        total_payroll: 220_000.0
      )
    end

    it "returns median and interquartile range" do
      # sorted: 30k, 40k, 50k, 100k
      expect(result).to include(median: 45_000.0, p25: 37_500.0, p75: 62_500.0)
    end

    it "breaks down by job title, highest average first, ties by name" do
      expect(result[:by_job_title]).to eq([
        { job_title: "Manager", headcount: 1, min: 100_000.0, max: 100_000.0, average: 100_000.0, total_payroll: 100_000.0 },
        { job_title: "Designer", headcount: 1, min: 40_000.0, max: 40_000.0, average: 40_000.0, total_payroll: 40_000.0 },
        { job_title: "Engineer", headcount: 2, min: 30_000.0, max: 50_000.0, average: 40_000.0, total_payroll: 80_000.0 }
      ])
    end

    it "breaks down by department" do
      expect(result[:by_department].map { |row| [ row[:department], row[:headcount] ] })
        .to eq([ [ "Engineering", 3 ], [ "Design", 1 ] ])
    end

    it "returns nil for a country with no employees" do
      expect(insights.country("Atlantis")).to be_nil
    end
  end

  describe "#job_title" do
    it "returns the average for a job title in a country and compares it to the country" do
      result = insights.job_title(country: "India", job_title: "Engineer")

      expect(result).to include(
        country: "India",
        job_title: "Engineer",
        headcount: 2,
        average: 40_000.0,
        min: 30_000.0,
        max: 50_000.0,
        median: 40_000.0,
        country_average: 55_000.0,
        difference_from_country_average_pct: -27.3
      )
    end

    it "does not mix in the same job title from other countries" do
      result = insights.job_title(country: "Germany", job_title: "Engineer")

      expect(result).to include(headcount: 1, average: 80_000.0)
    end

    it "returns nil when nobody holds that title in the country" do
      expect(insights.job_title(country: "Germany", job_title: "Designer")).to be_nil
    end
  end

  describe "#overview" do
    it "summarises the whole organisation and each country" do
      result = insights.overview

      expect(result).to include(headcount: 5, country_count: 2, total_payroll: 300_000.0, average: 60_000.0, median: 50_000.0)
      expect(result[:countries].map { |row| [ row[:country], row[:headcount], row[:average] ] })
        .to eq([ [ "India", 4, 55_000.0 ], [ "Germany", 1, 80_000.0 ] ])
    end
  end

  describe ".percentile" do
    it "interpolates between ranks" do
      expect(described_class.percentile([ 10, 20, 30, 40 ], 50)).to eq(25.0)
      expect(described_class.percentile([ 10, 20, 30 ], 50)).to eq(20.0)
    end

    it "handles single values and empty input" do
      expect(described_class.percentile([ 42 ], 75)).to eq(42.0)
      expect(described_class.percentile([], 50)).to be_nil
    end
  end
end
