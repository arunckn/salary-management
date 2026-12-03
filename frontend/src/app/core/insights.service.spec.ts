import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { InsightsService } from './insights.service';

describe('InsightsService', () => {
  let service: InsightsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(InsightsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests country insights by country name', () => {
    service.country('India').subscribe((data) => expect(data.average).toBe(50000));

    const req = http.expectOne((r) => r.url === '/api/v1/insights/country');
    expect(req.request.params.get('country')).toBe('India');
    req.flush({ data: { average: 50000 } });
  });

  it('requests job title insights with country and job_title params', () => {
    service.jobTitle('India', 'Data Analyst').subscribe((data) => expect(data.headcount).toBe(3));

    const req = http.expectOne((r) => r.url === '/api/v1/insights/job_title');
    expect(req.request.params.get('country')).toBe('India');
    expect(req.request.params.get('job_title')).toBe('Data Analyst');
    req.flush({ data: { headcount: 3 } });
  });

  it('unwraps the lookups payload', () => {
    service.lookups().subscribe((data) => expect(data.countries).toEqual(['India']));

    http.expectOne('/api/v1/lookups').flush({
      data: { countries: ['India'], job_titles: [], departments: [], employment_types: [] },
    });
  });
});
