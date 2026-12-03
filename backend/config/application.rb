require_relative "boot"

require "rails"
require "active_model/railtie"
require "active_record/railtie"
require "action_controller/railtie"

Bundler.require(*Rails.groups)

module SalaryManagement
  class Application < Rails::Application
    config.load_defaults 8.0

    config.autoload_lib(ignore: %w[assets tasks])

    # JSON API only: no views, cookies, or sessions.
    config.api_only = true

    config.time_zone = "UTC"

    config.generators do |g|
      g.test_framework :rspec
      g.orm :active_record
    end
  end
end
