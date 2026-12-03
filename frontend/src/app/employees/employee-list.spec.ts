import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

import { Employee, Lookups, Paginated } from '../core/models';
import { EmployeeList } from './employee-list';

const ada: Employee = {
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
const grace: Employee = { ...ada, id: 2, full_name: 'Grace Hopper', email: 'grace@acme.test', employment_type: 'contract' };

const lookups: Lookups = {
  countries: ['India', 'United Kingdom'],
  job_titles: ['Software Engineer'],
  departments: ['Engineering'],
  employment_types: ['full_time', 'part_time', 'contract'],
};

function page(data: Employee[], total = data.length): Paginated<Employee> {
  return { data, meta: { page: 1, per_page: 25, total, total_pages: Math.ceil(total / 25) } };
}

describe('EmployeeList', () => {
  let fixture: ComponentFixture<EmployeeList>;
  let component: EmployeeList;
  let http: HttpTestingController;
  const dialog = { open: vi.fn() };

  const expectList = (): TestRequest => http.expectOne((r) => r.url === '/api/v1/employees' && r.method === 'GET');
  const render = async () => {
    TestBed.tick();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    dialog.open.mockReset();
    await TestBed.configureTestingModule({
      imports: [EmployeeList],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: MatDialog, useValue: dialog }],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EmployeeList);
    component = fixture.componentInstance;
    TestBed.tick();

    http.expectOne('/api/v1/lookups').flush({ data: lookups });
  });

  afterEach(() => http.verify());

  it('loads the first page sorted by name and renders rows', async () => {
    const req = expectList();
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('sort')).toBe('full_name');
    expect(req.request.params.get('direction')).toBe('asc');
    req.flush(page([ada, grace], 2));
    await render();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Ada Lovelace');
    expect(text).toContain('Grace Hopper');
    expect(text).toContain('2 employees');
    expect(text).toContain('Contract');
    expect(text).toContain('$90,000');
  });

  it('shows an empty state', async () => {
    expectList().flush(page([]));
    await render();

    expect(fixture.nativeElement.textContent).toContain('No employees found');
  });

  it('shows an error when the API fails', async () => {
    expectList().flush('boom', { status: 500, statusText: 'Server Error' });
    await render();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Could not load employees');
  });

  it('debounces search and resets to the first page', async () => {
    expectList().flush(page([ada]));
    component.onPage({ pageIndex: 2, pageSize: 25, length: 100 });
    TestBed.tick();
    expectList().flush(page([ada]));

    vi.useFakeTimers();
    component.search.setValue('ad');
    component.search.setValue('ada ');
    vi.advanceTimersByTime(300);
    vi.useRealTimers();
    TestBed.tick();

    const req = expectList();
    expect(req.request.params.get('q')).toBe('ada');
    expect(req.request.params.get('page')).toBe('1');
    req.flush(page([ada]));
  });

  it('requests server-side sorting and falls back to the default sort when cleared', () => {
    expectList().flush(page([ada]));

    component.onSort({ active: 'salary', direction: 'desc' });
    TestBed.tick();
    let req = expectList();
    expect(req.request.params.get('sort')).toBe('salary');
    expect(req.request.params.get('direction')).toBe('desc');
    req.flush(page([ada]));

    component.onSort({ active: 'salary', direction: '' });
    TestBed.tick();
    req = expectList();
    expect(req.request.params.get('sort')).toBe('full_name');
    req.flush(page([ada]));
  });

  it('filters by country and clears filters', () => {
    expectList().flush(page([ada]));

    component.filterBy('country', 'India');
    TestBed.tick();
    expect(expectList().request.params.get('country')).toBe('India');
    expect(component.hasFilters()).toBe(true);

    component.clearFilters();
    TestBed.tick();
    expect(expectList().request.params.has('country')).toBe(false);
    expect(component.hasFilters()).toBe(false);
  });

  it('deletes an employee after confirmation and reloads the list', () => {
    expectList().flush(page([ada, grace]));
    dialog.open.mockReturnValue({ afterClosed: () => of(true) });

    component.confirmDelete(ada);

    const del = http.expectOne('/api/v1/employees/1');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });

    expectList().flush(page([grace]));
    http.expectOne('/api/v1/lookups').flush({ data: lookups });
  });

  it('does nothing when deletion is cancelled', () => {
    expectList().flush(page([ada]));
    dialog.open.mockReturnValue({ afterClosed: () => of(false) });

    component.confirmDelete(ada);

    http.expectNone('/api/v1/employees/1');
  });

  it('reloads after an employee is added', () => {
    expectList().flush(page([ada]));
    dialog.open.mockReturnValue({ afterClosed: () => of(grace) });

    component.openCreate();

    expect(dialog.open.mock.calls[0][1].data).toEqual({ employee: null, lookups });
    expectList().flush(page([ada, grace]));
    http.expectOne('/api/v1/lookups').flush({ data: lookups });
  });
});
