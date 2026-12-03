import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountryInsights, JobTitleInsights, Overview } from '../core/models';
import { InsightsPage, relativeTo } from './insights-page';

const overview: Overview = {
  headcount: 3,
  min: 40000,
  max: 90000,
  average: 63333.33,
  total_payroll: 190000,
  median: 60000,
  country_count: 2,
  countries: [
    { country: 'India', headcount: 2, min: 40000, max: 60000, average: 50000, total_payroll: 100000 },
    { country: 'Germany', headcount: 1, min: 90000, max: 90000, average: 90000, total_payroll: 90000 },
  ],
};

const india: CountryInsights = {
  country: 'India',
  headcount: 2,
  min: 40000,
  max: 60000,
  average: 50000,
  total_payroll: 100000,
  median: 50000,
  p25: 45000,
  p75: 55000,
  by_job_title: [{ job_title: 'Engineer', headcount: 2, min: 40000, max: 60000, average: 50000, total_payroll: 100000 }],
  by_department: [{ department: 'Engineering', headcount: 2, min: 40000, max: 60000, average: 50000, total_payroll: 100000 }],
};

const engineer: JobTitleInsights = {
  country: 'India',
  job_title: 'Engineer',
  headcount: 2,
  min: 40000,
  max: 60000,
  average: 50000,
  total_payroll: 100000,
  median: 50000,
  country_average: 50000,
  difference_from_country_average_pct: 0,
};

describe('InsightsPage', () => {
  let fixture: ComponentFixture<InsightsPage>;
  let http: HttpTestingController;

  const render = async () => {
    TestBed.tick();
    await fixture.whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [InsightsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(InsightsPage);
  });

  afterEach(() => http.verify());

  it('shows the overview and drills into the largest country by default', async () => {
    http.expectOne('/api/v1/insights/overview').flush({ data: overview });

    const countryReq = http.expectOne((r) => r.url === '/api/v1/insights/country');
    expect(countryReq.request.params.get('country')).toBe('India');
    countryReq.flush({ data: india });
    await render();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('$190,000'); // payroll
    expect(text).toContain('$45,000 – $55,000'); // middle 50%
    expect(text).toContain('Engineering');
  });

  it('loads the average salary for a job title in the selected country', async () => {
    http.expectOne('/api/v1/insights/overview').flush({ data: overview });
    http.expectOne((r) => r.url === '/api/v1/insights/country').flush({ data: india });

    fixture.componentInstance.selectJobTitle('Engineer');

    const req = http.expectOne((r) => r.url === '/api/v1/insights/job_title');
    expect(req.request.params.get('country')).toBe('India');
    expect(req.request.params.get('job_title')).toBe('Engineer');
    req.flush({ data: engineer });
    await render();

    const result = fixture.nativeElement.querySelector('[data-testid="job-title-result"]') as HTMLElement;
    expect(result.textContent).toContain('Average Engineer salary');
    expect(result.textContent).toContain('$50,000');
  });

  it('switches countries and clears the previous job title selection', () => {
    http.expectOne('/api/v1/insights/overview').flush({ data: overview });
    http.expectOne((r) => r.url === '/api/v1/insights/country').flush({ data: india });
    fixture.componentInstance.selectJobTitle('Engineer');
    http.expectOne((r) => r.url === '/api/v1/insights/job_title').flush({ data: engineer });

    fixture.componentInstance.selectCountry('Germany');

    expect(fixture.componentInstance.jobTitle()).toBeNull();
    expect(http.expectOne((r) => r.url === '/api/v1/insights/country').request.params.get('country')).toBe('Germany');
  });

  it('shows an error if the overview fails', async () => {
    http.expectOne('/api/v1/insights/overview').flush('boom', { status: 500, statusText: 'Error' });
    await render();

    expect(fixture.nativeElement.textContent).toContain('Could not load insights');
  });
});

describe('relativeTo', () => {
  it('computes the relative difference', () => {
    expect(relativeTo(110, 100)).toBeCloseTo(0.1);
    expect(relativeTo(90, 100)).toBeCloseTo(-0.1);
    expect(relativeTo(5, 0)).toBeNull();
  });
});
