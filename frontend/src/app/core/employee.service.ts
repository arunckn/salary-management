import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_BASE_URL, toHttpParams } from './api';
import { Employee, EmployeeInput, EmployeeListParams, Paginated } from './models';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/employees`;

  list(params: EmployeeListParams = {}): Observable<Paginated<Employee>> {
    return this.http.get<Paginated<Employee>>(this.baseUrl, { params: toHttpParams(params) });
  }

  get(id: number): Observable<Employee> {
    return this.http.get<{ data: Employee }>(`${this.baseUrl}/${id}`).pipe(map((res) => res.data));
  }

  create(employee: EmployeeInput): Observable<Employee> {
    return this.http
      .post<{ data: Employee }>(this.baseUrl, { employee })
      .pipe(map((res) => res.data));
  }

  update(id: number, employee: Partial<EmployeeInput>): Observable<Employee> {
    return this.http
      .patch<{ data: Employee }>(`${this.baseUrl}/${id}`, { employee })
      .pipe(map((res) => res.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
