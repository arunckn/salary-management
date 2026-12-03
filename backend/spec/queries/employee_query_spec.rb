require "rails_helper"

RSpec.describe EmployeeQuery do
  def run(params = {})
    described_class.new(ActionController::Parameters.new(params)).call
  end

  let!(:alice) { create(:employee, full_name: "Alice Smith", country: "India", job_title: "Designer", salary: 40_000) }
  let!(:bob)   { create(:employee, full_name: "Bob Jones", country: "Germany", job_title: "Engineer", salary: 90_000) }
  let!(:cara)  { create(:employee, full_name: "Cara Smith", country: "India", job_title: "Engineer", department: "Platform", salary: 60_000) }

  it "returns everyone sorted by name by default" do
    expect(run.records.map(&:full_name)).to eq([ "Alice Smith", "Bob Jones", "Cara Smith" ])
  end

  it "filters by country, job title and department" do
    expect(run(country: "India").records).to contain_exactly(alice, cara)
    expect(run(country: "India", job_title: "Engineer").records).to contain_exactly(cara)
    expect(run(department: "Platform").records).to contain_exactly(cara)
  end

  it "searches name, email and job title case-insensitively" do
    expect(run(q: "smith").records).to contain_exactly(alice, cara)
    expect(run(q: "ENGIN").records).to contain_exactly(bob, cara)
  end

  it "treats LIKE wildcards in the search term literally" do
    expect(run(q: "%").records).to be_empty
  end

  it "sorts by a whitelisted column in either direction" do
    expect(run(sort: "salary", direction: "desc").records.map(&:salary)).to eq([ 90_000, 60_000, 40_000 ])
  end

  it "falls back to the default sort for unknown columns" do
    expect(run(sort: "salary; DROP TABLE employees").records.first).to eq(alice)
  end

  it "paginates and reports totals" do
    result = run(per_page: 2, page: 2)

    expect(result.records.map(&:full_name)).to eq([ "Cara Smith" ])
    expect(result.total).to eq(3)
    expect(result.total_pages).to eq(2)
  end

  it "clamps per_page and page to sane values" do
    result = run(per_page: 10_000, page: -5)

    expect(result.per_page).to eq(EmployeeQuery::MAX_PER_PAGE)
    expect(result.page).to eq(1)
  end
end
