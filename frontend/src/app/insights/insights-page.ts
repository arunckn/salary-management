import { CurrencyPipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EMPTY, Subject, catchError, switchMap, tap } from 'rxjs';

import { InsightsService } from '../core/insights.service';
import { CountryInsights, JobTitleInsights, Overview } from '../core/models';

/** Percentage difference of value vs baseline, e.g. -0.12 for 12% below. */
export function relativeTo(value: number, baseline: number): number | null {
  return baseline ? (value - baseline) / baseline : null;
}

@Component({
  selector: 'app-insights-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DecimalPipe,
    PercentPipe,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './insights-page.html',
  styleUrl: './insights-page.scss',
})
export class InsightsPage {
  private readonly insights = inject(InsightsService);

  readonly countryColumns = ['country', 'headcount', 'min', 'average', 'max', 'total_payroll'];
  readonly jobTitleColumns = ['job_title', 'headcount', 'min', 'average', 'max', 'vs_country'];
  readonly departmentColumns = ['department', 'headcount', 'average', 'total_payroll'];
  readonly relativeTo = relativeTo;

  readonly overview = signal<Overview | null>(null);
  readonly country = signal<CountryInsights | null>(null);
  readonly jobTitle = signal<JobTitleInsights | null>(null);
  readonly selectedCountry = signal<string | null>(null);
  readonly selectedJobTitle = signal<string | null>(null);
  readonly loadingCountry = signal(false);
  readonly error = signal<string | null>(null);

  /** Highest country average, used to scale the inline bars. */
  readonly maxCountryAverage = computed(() =>
    Math.max(0, ...(this.overview()?.countries.map((c) => c.average) ?? [])),
  );

  private readonly countryChange$ = new Subject<string>();
  private readonly jobTitleChange$ = new Subject<{ country: string; jobTitle: string }>();

  constructor() {
    this.countryChange$
      .pipe(
        tap((country) => {
          this.selectedCountry.set(country);
          this.selectedJobTitle.set(null);
          this.jobTitle.set(null);
          this.loadingCountry.set(true);
        }),
        switchMap((country) => this.insights.country(country).pipe(catchError(() => this.fail()))),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        this.country.set(data);
        this.loadingCountry.set(false);
      });

    this.jobTitleChange$
      .pipe(
        tap(({ jobTitle }) => this.selectedJobTitle.set(jobTitle)),
        switchMap(({ country, jobTitle }) =>
          this.insights.jobTitle(country, jobTitle).pipe(catchError(() => this.fail())),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((data) => this.jobTitle.set(data));

    this.insights
      .overview()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (overview) => {
          this.overview.set(overview);
          const largest = overview.countries[0]?.country;
          if (largest) this.selectCountry(largest);
        },
        error: () => this.error.set('Could not load insights. Is the API running?'),
      });
  }

  selectCountry(country: string): void {
    if (country && country !== this.selectedCountry()) this.countryChange$.next(country);
  }

  selectJobTitle(jobTitle: string): void {
    const country = this.selectedCountry();
    if (country && jobTitle) this.jobTitleChange$.next({ country, jobTitle });
  }

  barWidth(value: number): string {
    const max = this.maxCountryAverage();
    return max ? `${Math.round((value / max) * 100)}%` : '0%';
  }

  private fail() {
    this.loadingCountry.set(false);
    this.error.set('Could not load insights. Please try again.');
    return EMPTY;
  }
}
