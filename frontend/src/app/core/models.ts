export type EmploymentType = 'full_time' | 'part_time' | 'contract';

export interface Employee {
  id: number;
  full_name: string;
  email: string;
  job_title: string;
  department: string;
  country: string;
  salary: number;
  employment_type: EmploymentType;
  hire_date: string;
  created_at?: string;
  updated_at?: string;
}

export type EmployeeInput = Omit<Employee, 'id' | 'created_at' | 'updated_at'>;

export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export type SortDirection = 'asc' | 'desc';

export interface EmployeeListParams {
  q?: string;
  country?: string;
  department?: string;
  job_title?: string;
  page?: number;
  per_page?: number;
  sort?: string;
  direction?: SortDirection;
}

export interface SalaryStats {
  headcount: number;
  min: number;
  max: number;
  average: number;
  total_payroll: number;
}

export interface CountryRow extends SalaryStats {
  country: string;
}

export interface JobTitleRow extends SalaryStats {
  job_title: string;
}

export interface DepartmentRow extends SalaryStats {
  department: string;
}

export interface Overview extends SalaryStats {
  median: number;
  country_count: number;
  countries: CountryRow[];
}

export interface CountryInsights extends SalaryStats {
  country: string;
  median: number;
  p25: number;
  p75: number;
  by_job_title: JobTitleRow[];
  by_department: DepartmentRow[];
}

export interface JobTitleInsights extends SalaryStats {
  country: string;
  job_title: string;
  median: number;
  country_average: number;
  difference_from_country_average_pct: number | null;
}

export interface Lookups {
  countries: string[];
  job_titles: string[];
  departments: string[];
  employment_types: EmploymentType[];
}

/** Field name -> human readable messages, as returned by Rails on 422. */
export type ValidationErrors = Record<string, string[]>;

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
};
