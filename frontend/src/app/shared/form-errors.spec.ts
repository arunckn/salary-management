import { FormControl, FormGroup, Validators } from '@angular/forms';

import { applyServerErrors, errorMessage, filterOptions, notInFuture, todayIso } from './form-errors';

describe('form helpers', () => {
  describe('applyServerErrors', () => {
    it('attaches messages to matching controls and returns the rest', () => {
      const form = new FormGroup({ email: new FormControl('a@b.c') });

      const unmatched = applyServerErrors(form, {
        email: ['Email has already been taken'],
        base: ['Something else'],
      });

      expect(form.get('email')?.errors).toEqual({ server: 'Email has already been taken' });
      expect(form.get('email')?.touched).toBe(true);
      expect(unmatched).toEqual(['Something else']);
    });
  });

  describe('errorMessage', () => {
    it('describes common validator errors', () => {
      const control = new FormControl('', Validators.required);
      expect(errorMessage(control)).toBe('This field is required');

      control.setErrors({ min: { min: 1, actual: 0 } });
      expect(errorMessage(control)).toBe('Must be at least 1');
    });

    it('prefers server errors', () => {
      const control = new FormControl('x');
      control.setErrors({ required: true, server: 'From server' });
      expect(errorMessage(control)).toBe('From server');
    });

    it('returns null for valid controls', () => {
      expect(errorMessage(new FormControl('ok'))).toBeNull();
    });
  });

  describe('notInFuture', () => {
    const validator = notInFuture(() => '2026-06-15');

    it('allows today and past dates', () => {
      expect(validator(new FormControl('2026-06-15'))).toBeNull();
      expect(validator(new FormControl('2020-01-01'))).toBeNull();
    });

    it('rejects future dates', () => {
      expect(validator(new FormControl('2026-06-16'))).toEqual({ future: true });
    });
  });

  it('todayIso formats as YYYY-MM-DD', () => {
    expect(todayIso(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
  });

  it('filterOptions matches case-insensitively and limits results', () => {
    const options = ['India', 'Indonesia', 'Germany'];
    expect(filterOptions(options, 'ind')).toEqual(['India', 'Indonesia']);
    expect(filterOptions(options, '')).toEqual(options);
    expect(filterOptions(options, 'in', 1)).toEqual(['India']);
  });
});
