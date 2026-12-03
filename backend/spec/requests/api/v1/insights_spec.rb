require "rails_helper"

RSpec.describe "Api::V1::Insights", type: :request do
  before do
    create(:employee, country: "India", job_title: "Engineer", salary: 40_000)
    create(:employee, country: "India", job_title: "Engineer", salary: 60_000)
    create(:employee, country: "Germany", job_title: "Engineer", salary: 90_000)
  end

  describe "GET /api/v1/insights/overview" do
    it "returns org-wide metrics" do
      get "/api/v1/insights/overview"

      expect(response).to have_http_status(:ok)
      expect(json["data"]).to include("headcount" => 3, "country_count" => 2)
      expect(json.dig("data", "countries").size).to eq(2)
    end
  end

  describe "GET /api/v1/insights/country" do
    it "returns min, max and average for the country" do
      get "/api/v1/insights/country", params: { country: "India" }

      expect(response).to have_http_status(:ok)
      expect(json["data"]).to include("min" => 40_000.0, "max" => 60_000.0, "average" => 50_000.0)
    end

    it "returns 404 for an unknown country" do
      get "/api/v1/insights/country", params: { country: "Atlantis" }

      expect(response).to have_http_status(:not_found)
    end

    it "returns 400 without a country" do
      get "/api/v1/insights/country"

      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "GET /api/v1/insights/job_title" do
    it "returns the average salary for a job title in a country" do
      get "/api/v1/insights/job_title", params: { country: "India", job_title: "Engineer" }

      expect(response).to have_http_status(:ok)
      expect(json["data"]).to include("headcount" => 2, "average" => 50_000.0)
    end
  end

  describe "GET /api/v1/lookups" do
    it "returns distinct filter values" do
      get "/api/v1/lookups"

      expect(json["data"]).to include(
        "countries" => [ "Germany", "India" ],
        "job_titles" => [ "Engineer" ],
        "employment_types" => Employee::EMPLOYMENT_TYPES
      )
    end
  end
end
