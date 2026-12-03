import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';

import { EmployeeService } from '../core/employee.service';
import {
  EMPLOYMENT_TYPE_LABELS,
  Employee,
  EmployeeInput,
  EmploymentType,
  Lookups,
} from '../core/models';
import { applyServerErrors, errorMessage, filterOptions, notInFuture, todayIso } from '../shared/form-errors';

export interface EmployeeFormData {
  /** Null when creating a new employee. */
  employee: Employee | null;
  lookups: Lookups | null;
}

@Component({
  selector: 'app-employee-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  templateUrl: './employee-form-dialog.html',
  styleUrl: './employee-form-dialog.scss',
})
export class EmployeeFormDialog {
  private readonly data = inject<EmployeeFormData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<EmployeeFormDialog, Employee>>(MatDialogRef);
  private readonly employees = inject(EmployeeService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly isEdit = this.data.employee !== null;
  readonly today = todayIso();
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly employmentTypes = Object.entries(EMPLOYMENT_TYPE_LABELS) as [EmploymentType, string][];
  readonly errorMessage = errorMessage;

  readonly form = this.fb.group({
    full_name: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    job_title: ['', [Validators.required, Validators.maxLength(100)]],
    department: ['', [Validators.required, Validators.maxLength(100)]],
    country: ['', [Validators.required, Validators.maxLength(100)]],
    salary: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(10_000_000),
    ]),
    employment_type: this.fb.control<EmploymentType>('full_time', Validators.required),
    hire_date: ['', [Validators.required, notInFuture()]],
  });

  readonly jobTitleOptions = this.autocomplete('job_title', this.data.lookups?.job_titles);
  readonly departmentOptions = this.autocomplete('department', this.data.lookups?.departments);
  readonly countryOptions = this.autocomplete('country', this.data.lookups?.countries);

  constructor() {
    const employee = this.data.employee;
    if (employee) {
      const { id, created_at, updated_at, ...values } = employee;
      this.form.patchValue(values);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const payload = this.form.getRawValue() as EmployeeInput;
    const request$: Observable<Employee> = this.data.employee
      ? this.employees.update(this.data.employee.id, payload)
      : this.employees.create(payload);

    request$.subscribe({
      next: (saved) => this.dialogRef.close(saved),
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        if (err.status === 422) {
          const unmatched = applyServerErrors(this.form, err.error?.errors);
          this.formError.set(unmatched.length ? unmatched.join('. ') : 'Please fix the highlighted fields.');
        } else {
          this.formError.set('Could not save the employee. Please try again.');
        }
      },
    });
  }

  private autocomplete(field: 'job_title' | 'department' | 'country', options: string[] | undefined) {
    const control = this.form.controls[field];
    const value = toSignal(control.valueChanges, { initialValue: control.value });
    return computed(() => filterOptions(options ?? [], value()));
  }
}
