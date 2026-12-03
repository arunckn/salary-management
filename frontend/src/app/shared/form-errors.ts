import { AbstractControl, FormGroup, ValidationErrors as NgValidationErrors, ValidatorFn } from '@angular/forms';

import { ValidationErrors } from '../core/models';

/** Local calendar date as YYYY-MM-DD (what <input type="date"> uses). */
export function todayIso(now: Date = new Date()): string {
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function notInFuture(today: () => string = todayIso): ValidatorFn {
  return (control: AbstractControl): NgValidationErrors | null => {
    const value = control.value as string | null;
    return value && value > today() ? { future: true } : null;
  };
}

/**
 * Copies Rails 422 errors onto matching form controls as a `server` error.
 * Returns messages for fields the form doesn't have, so they can be shown globally.
 */
export function applyServerErrors(form: FormGroup, errors: ValidationErrors | undefined): string[] {
  const unmatched: string[] = [];
  for (const [field, messages] of Object.entries(errors ?? {})) {
    const control = form.get(field);
    if (!control) {
      unmatched.push(...messages);
      continue;
    }
    control.setErrors({ ...(control.errors ?? {}), server: messages.join('. ') });
    control.markAsTouched();
  }
  return unmatched;
}

/** First human-readable error for a control, or null. */
export function errorMessage(control: AbstractControl | null): string | null {
  if (!control?.errors) return null;
  const e = control.errors;
  if (e['server']) return e['server'];
  if (e['required']) return 'This field is required';
  if (e['email']) return 'Enter a valid email address';
  if (e['min']) return `Must be at least ${e['min'].min}`;
  if (e['max']) return `Must be at most ${e['max'].max.toLocaleString()}`;
  if (e['maxlength']) return `Must be at most ${e['maxlength'].requiredLength} characters`;
  if (e['future']) return "Can't be in the future";
  return 'Invalid value';
}

/** Case-insensitive "contains" filter for autocomplete options. */
export function filterOptions(options: readonly string[], term: string | null | undefined, limit = 50): string[] {
  const needle = (term ?? '').trim().toLowerCase();
  const matches = needle ? options.filter((o) => o.toLowerCase().includes(needle)) : options;
  return matches.slice(0, limit);
}
