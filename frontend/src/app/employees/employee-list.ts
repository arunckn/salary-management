import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EMPTY, Subject, catchError, debounceTime, distinctUntilChanged, map, merge, switchMap, tap } from 'rxjs';

import { EmployeeService } from '../core/employee.service';
import { InsightsService } from '../core/insights.service';
import {
  EMPLOYMENT_TYPE_LABELS,
  Employee,
  EmployeeListParams,
  Lookups,
  PageMeta,
} from '../core/models';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';
import { EmployeeFormData, EmployeeFormDialog } from './employee-form-dialog';

export const DEFAULT_LIST_PARAMS: EmployeeListParams = {
  page: 1,
  per_page: 25,
  sort: 'full_name',
  direction: 'asc',
};

@Component({
  selector: 'app-employee-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.scss',
})
export class EmployeeList {
  private readonly employees = inject(EmployeeService);
  private readonly insights = inject(InsightsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly columns = ['full_name', 'job_title', 'department', 'country', 'salary', 'hire_date', 'actions'];
  readonly pageSizeOptions = [10, 25, 50, 100];
  readonly typeLabels: Record<string, string> = EMPLOYMENT_TYPE_LABELS;

  readonly search = new FormControl('', { nonNullable: true });
  readonly params = signal<EmployeeListParams>({ ...DEFAULT_LIST_PARAMS });
  readonly rows = signal<Employee[]>([]);
  readonly meta = signal<PageMeta>({ page: 1, per_page: 25, total: 0, total_pages: 0 });
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly lookups = signal<Lookups | null>(null);

  private readonly reload$ = new Subject<void>();

  constructor() {
    this.search.valueChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((q) => this.patchParams({ q, page: 1 }));

    merge(toObservable(this.params), this.reload$.pipe(map(() => this.params())))
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((params) =>
          this.employees.list(params).pipe(
            catchError(() => {
              this.loading.set(false);
              this.error.set('Could not load employees. Is the API running?');
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.rows.set(result.data);
        this.meta.set(result.meta);
        this.loading.set(false);
      });

    this.loadLookups();
  }

  onPage(event: PageEvent): void {
    this.patchParams({ page: event.pageIndex + 1, per_page: event.pageSize });
  }

  onSort(sort: Sort): void {
    if (!sort.direction) {
      this.patchParams({ sort: DEFAULT_LIST_PARAMS.sort, direction: DEFAULT_LIST_PARAMS.direction, page: 1 });
      return;
    }
    this.patchParams({ sort: sort.active, direction: sort.direction, page: 1 });
  }

  filterBy(field: 'country' | 'department', value: string): void {
    this.patchParams({ [field]: value, page: 1 });
  }

  hasFilters(): boolean {
    const { q, country, department } = this.params();
    return Boolean(q || country || department);
  }

  clearFilters(): void {
    this.search.setValue('', { emitEvent: false });
    this.params.set({ ...DEFAULT_LIST_PARAMS, per_page: this.params().per_page });
  }

  openCreate(): void {
    this.openForm(null);
  }

  openEdit(employee: Employee): void {
    this.openForm(employee);
  }

  confirmDelete(employee: Employee): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: {
          title: 'Delete employee?',
          message: `${employee.full_name} will be permanently removed. This can't be undone.`,
          confirmText: 'Delete',
        },
      })
      .afterClosed()
      .pipe(switchMap((confirmed) => (confirmed ? this.employees.delete(employee.id) : EMPTY)))
      .subscribe({
        next: () => {
          this.snackBar.open(`${employee.full_name} deleted`, 'OK', { duration: 3000 });
          // Step back a page if we just removed the last row on it.
          const { page = 1 } = this.params();
          if (this.rows().length === 1 && page > 1) {
            this.patchParams({ page: page - 1 });
          } else {
            this.reload$.next();
          }
          this.loadLookups();
        },
        error: () => this.snackBar.open('Could not delete employee', 'Dismiss', { duration: 5000 }),
      });
  }

  private openForm(employee: Employee | null): void {
    this.dialog
      .open<EmployeeFormDialog, EmployeeFormData, Employee>(EmployeeFormDialog, {
        data: { employee, lookups: this.lookups() },
        width: '640px',
        maxWidth: '95vw',
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) return;
        this.snackBar.open(`${saved.full_name} ${employee ? 'updated' : 'added'}`, 'OK', { duration: 3000 });
        this.reload$.next();
        this.loadLookups();
      });
  }

  private patchParams(patch: Partial<EmployeeListParams>): void {
    this.params.update((current) => ({ ...current, ...patch }));
  }

  private loadLookups(): void {
    this.insights.lookups().subscribe({
      next: (lookups) => this.lookups.set(lookups),
      error: () => this.lookups.set(null),
    });
  }
}
