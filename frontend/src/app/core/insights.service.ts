import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_BASE_URL, toHttpParams } from './api';
import { CountryInsights, JobTitleInsights, Lookups, Overview } from './models';

@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  overview(): Observable<Overview> {
    return this.http
      .get<{ data: Overview }>(`${this.baseUrl}/insights/overview`)
      .pipe(map((res) => res.data));
  }

  country(country: string): Observable<CountryInsights> {
    return this.http
      .get<{ data: CountryInsights }>(`${this.baseUrl}/insights/country`, {
        params: toHttpParams({ country }),
      })
      .pipe(map((res) => res.data));
  }

  jobTitle(country: string, jobTitle: string): Observable<JobTitleInsights> {
    return this.http
      .get<{ data: JobTitleInsights }>(`${this.baseUrl}/insights/job_title`, {
        params: toHttpParams({ country, job_title: jobTitle }),
      })
      .pipe(map((res) => res.data));
  }

  lookups(): Observable<Lookups> {
    return this.http
      .get<{ data: Lookups }>(`${this.baseUrl}/lookups`)
      .pipe(map((res) => res.data));
  }
}
