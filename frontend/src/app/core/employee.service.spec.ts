import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { EmployeeService } from './employee.service';
import { Employee } from './models';

const employee: Employee = {
  id: 1,
  full_name: 'Ada Lovelace',
  email: 'ada@acme.test',
  job_title: 'Software Engineer',
  department: 'Engineering',
  country: 'United Kingdom',
  salary: 90000,
  employment_type: 'full_time',
  hire_date: '2020-01-01',
};

describe('EmployeeService', () => {
  let service: EmployeeService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EmployeeService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists employees, sending only non-empty filters', () => {
    service.list({ q: 'ada', country: '', page: 2, per_page: 25, sort: 'salary', direction: 'desc' }).subscribe((res) => {
      expect(res.meta.total).toBe(1);
    });

    const req = http.expectOne((r) => r.url === '/api/v1/employees');
    expect(req.request.params.get('q')).toBe('ada');
    expect(req.request.params.has('country')).toBe(false);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('direction')).toBe('desc');
    req.flush({ data: [employee], meta: { page: 2, per_page: 25, total: 1, total_pages: 1 } });
  });

  it('creates an employee wrapped in an "employee" key', () => {
    const { id, ...input } = employee;
    service.create(input).subscribe((created) => expect(created.id).toBe(id));

    const req = http.expectOne('/api/v1/employees');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ employee: input });
    req.flush({ data: employee });
  });

  it('updates an employee with PATCH', () => {
    service.update(1, { salary: 95000 }).subscribe((updated) => expect(updated.salary).toBe(95000));

    const req = http.expectOne('/api/v1/employees/1');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ employee: { salary: 95000 } });
    req.flush({ data: { ...employee, salary: 95000 } });
  });

  it('deletes an employee', () => {
    service.delete(1).subscribe();

    const req = http.expectOne('/api/v1/employees/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
