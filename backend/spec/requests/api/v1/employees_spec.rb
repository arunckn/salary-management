require "rails_helper"

RSpec.describe "Api::V1::Employees", type: :request do
  let(:valid_attributes) do
    {
      full_name: "Priya Sharma",
      email: "priya.sharma@acme.test",
      job_title: "Product Manager",
      department: "Product",
      country: "India",
      salary: 72_000,
      employment_type: "full_time",
      hire_date: "2021-04-01"
    }
  end

  describe "GET /api/v1/employees" do
    before { create_list(:employee, 3) }

    it "returns a paginated list with metadata" do
      get "/api/v1/employees", params: { per_page: 2 }

      expect(response).to have_http_status(:ok)
      expect(json["data"].size).to eq(2)
      expect(json["meta"]).to include("page" => 1, "per_page" => 2, "total" => 3, "total_pages" => 2)
      expect(json["data"].first.keys).to include("id", "full_name", "email", "job_title", "country", "salary")
    end
  end

  describe "GET /api/v1/employees/:id" do
    it "returns the employee" do
      employee = create(:employee, full_name: "Jane Doe")

      get "/api/v1/employees/#{employee.id}"

      expect(response).to have_http_status(:ok)
      expect(json.dig("data", "full_name")).to eq("Jane Doe")
    end

    it "returns 404 for an unknown id" do
      get "/api/v1/employees/0"

      expect(response).to have_http_status(:not_found)
    end
  end

  describe "POST /api/v1/employees" do
    it "creates an employee" do
      expect {
        post "/api/v1/employees", params: { employee: valid_attributes }, as: :json
      }.to change(Employee, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(json["data"]).to include("full_name" => "Priya Sharma", "salary" => 72_000.0)
    end

    it "returns field errors for invalid input" do
      post "/api/v1/employees", params: { employee: valid_attributes.merge(salary: -1, email: "") }, as: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"].keys).to include("salary", "email")
    end

    it "returns 400 when the employee payload is missing" do
      post "/api/v1/employees", params: {}, as: :json

      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "PATCH /api/v1/employees/:id" do
    let(:employee) { create(:employee, salary: 50_000) }

    it "updates the employee" do
      patch "/api/v1/employees/#{employee.id}", params: { employee: { salary: 55_000 } }, as: :json

      expect(response).to have_http_status(:ok)
      expect(employee.reload.salary).to eq(55_000)
    end

    it "rejects invalid updates" do
      patch "/api/v1/employees/#{employee.id}", params: { employee: { job_title: "" } }, as: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(employee.reload.job_title).to eq("Software Engineer")
    end
  end

  describe "DELETE /api/v1/employees/:id" do
    it "deletes the employee" do
      employee = create(:employee)

      expect {
        delete "/api/v1/employees/#{employee.id}"
      }.to change(Employee, :count).by(-1)

      expect(response).to have_http_status(:no_content)
    end
  end
end
