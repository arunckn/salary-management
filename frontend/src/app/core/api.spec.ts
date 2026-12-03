import { toHttpParams } from './api';

describe('toHttpParams', () => {
  it('drops undefined, null and empty-string values', () => {
    const params = toHttpParams({ q: '', country: undefined, department: null, page: 1 });

    expect(params.keys()).toEqual(['page']);
    expect(params.get('page')).toBe('1');
  });

  it('keeps zero and false', () => {
    const params = toHttpParams({ page: 0, flag: false });

    expect(params.get('page')).toBe('0');
    expect(params.get('flag')).toBe('false');
  });
});
