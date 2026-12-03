# The Angular app is served from a different origin in development
# (http://localhost:4200). Allowed origins are configurable per environment.
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*ENV.fetch("CORS_ORIGINS", "http://localhost:4200").split(",").map(&:strip))

    resource "/api/*",
      headers: :any,
      methods: %i[get post patch put delete options head]
  end
end
