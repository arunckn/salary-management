# Plain-Ruby serializer: explicit about the public shape of an employee and
# avoids an extra gem for a single resource.
module EmployeeSerializer
  module_function

  def call(employee)
    {
      id: employee.id,
      full_name: employee.full_name,
      email: employee.email,
      job_title: employee.job_title,
      department: employee.department,
      country: employee.country,
      salary: employee.salary.to_f,
      employment_type: employee.employment_type,
      hire_date: employee.hire_date&.iso8601,
      created_at: employee.created_at&.iso8601,
      updated_at: employee.updated_at&.iso8601
    }
  end
end
