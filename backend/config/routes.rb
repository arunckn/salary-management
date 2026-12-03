Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resources :employees, only: %i[index show create update destroy]

      get "insights/overview", to: "insights#overview"
      get "insights/country", to: "insights#country"
      get "insights/job_title", to: "insights#job_title"

      get "lookups", to: "lookups#index"
    end
  end
end
