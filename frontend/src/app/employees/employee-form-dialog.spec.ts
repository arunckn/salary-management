import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { EmployeeService } from '../core/employee.service';
import { Employee, EmployeeInput } from '../core/models';
import { EmployeeFormData, EmployeeFormDialog } from './employee-form-dialog';

const input: EmployeeInput = {
  full_name: 'Ada Lovelace',
  email: 'ada@acme.test',
  job_title: 'Software Engineer',
  department: 'Engineering',
  country: 'United Kingdom',
  salary: 90000,
  employment_type: 'full_time',
  hire_date: '2020-01-01',
};
const saved: Employee = { id: 7, ...input };

describe('EmployeeFormDialog', () => {
  const dialogRef = { close: vi.fn() };
  const service = { create: vi.fn(), update: vi.fn() };

  function setup(data: EmployeeFormData = { employee: null, lookups: null }) {
    TestBed.configureTestingModule({
      imports: [EmployeeFormDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: EmployeeService, useValue: service },
      ],
    });
    const fixture = TestBed.createComponent(EmployeeFormDialog);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  beforeEach(() => {
    dialogRef.close.mockReset();
    service.create.mockReset();
    service.update.mockReset();
  });

  it('does not submit an invalid form', () => {
    const component = setup();

    component.submit();

    expect(service.create).not.toHaveBeenCalled();
    expect(component.form.controls.full_name.touched).toBe(true);
    expect(component.form.controls.salary.hasError('required')).toBe(true);
  });

  it('rejects non-positive salaries and future hire dates', () => {
    const component = setup();
    component.form.patchValue({ ...input, salary: 0, hire_date: '2999-01-01' });

    expect(component.form.controls.salary.hasError('min')).toBe(true);
    expect(component.form.controls.hire_date.hasError('future')).toBe(true);
  });

  it('creates an employee and closes with the saved record', () => {
    service.create.mockReturnValue(of(saved));
    const component = setup();
    component.form.setValue(input);

    component.submit();

    expect(service.create).toHaveBeenCalledWith(input);
    expect(dialogRef.close).toHaveBeenCalledWith(saved);
  });

  it('pre-fills the form and updates when editing', () => {
    service.update.mockReturnValue(of({ ...saved, salary: 95000 }));
    const component = setup({ employee: saved, lookups: null });

    expect(component.isEdit).toBe(true);
    expect(component.form.getRawValue()).toEqual(input);

    component.form.patchValue({ salary: 95000 });
    component.submit();

    expect(service.update).toHaveBeenCalledWith(7, { ...input, salary: 95000 });
    expect(dialogRef.close).toHaveBeenCalled();
  });

  it('shows server validation errors on the matching fields', () => {
    service.create.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 422, error: { errors: { email: ['Email has already been taken'] } } }),
      ),
    );
    const component = setup();
    component.form.setValue(input);

    component.submit();

    expect(component.form.controls.email.getError('server')).toBe('Email has already been taken');
    expect(component.formError()).toBe('Please fix the highlighted fields.');
    expect(component.saving()).toBe(false);
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('shows a generic error for unexpected failures', () => {
    service.create.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const component = setup();
    component.form.setValue(input);

    component.submit();

    expect(component.formError()).toContain('Could not save');
  });

  it('suggests matching options from lookups', () => {
    const component = setup({
      employee: null,
      lookups: { countries: ['India', 'Indonesia', 'Germany'], job_titles: [], departments: [], employment_types: [] },
    });

    component.form.controls.country.setValue('ind');

    expect(component.countryOptions()).toEqual(['India', 'Indonesia']);
  });
});
