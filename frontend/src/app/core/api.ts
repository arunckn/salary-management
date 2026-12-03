import { HttpParams } from '@angular/common/http';
import { InjectionToken } from '@angular/core';

/** Base URL of the Rails API. Same-origin by default (dev proxy / nginx in prod). */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api/v1',
});

/** Builds HttpParams, dropping empty values so the API only sees real filters. */
export function toHttpParams(params: object): HttpParams {
  let httpParams = new HttpParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    httpParams = httpParams.set(key, String(value));
  }
  return httpParams;
}
