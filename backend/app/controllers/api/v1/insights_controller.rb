module Api
  module V1
    class InsightsController < ApplicationController
      def overview
        render json: { data: insights.overview }
      end

      def country
        country = params.require(:country)
        render_or_not_found(insights.country(country), "No employees found in #{country}")
      end

      def job_title
        country = params.require(:country)
        job_title = params.require(:job_title)

        render_or_not_found(
          insights.job_title(country: country, job_title: job_title),
          "No #{job_title} employees found in #{country}"
        )
      end

      private

      def insights
        @insights ||= SalaryInsights.new
      end

      def render_or_not_found(data, message)
        if data
          render json: { data: data }
        else
          render json: { error: message }, status: :not_found
        end
      end
    end
  end
end
