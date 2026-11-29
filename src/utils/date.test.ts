import { addMinutes, formatReviewInterval, isDue } from './date';

describe('addMinutes', () => {
  it('adds elapsed minutes without mutating input date', () => {
    const date = new Date('2026-11-29T23:55:00.000Z');

    const result = addMinutes(date, 10);

    expect(result).toEqual(new Date('2026-11-30T00:05:00.000Z'));
    expect(date).toEqual(new Date('2026-11-29T23:55:00.000Z'));
  });
});

describe('isDue', () => {
  it('treats the exact due time as due', () => {
    const now = Date.parse('2026-11-29T12:00:00.000Z');

    expect(isDue('2026-11-29T12:00:00.000Z', now)).toBe(true);
  });

  it('keeps future dates out of the due queue', () => {
    const now = Date.parse('2026-11-29T12:00:00.000Z');

    expect(isDue('2026-11-29T12:01:00.000Z', now)).toBe(false);
  });
});

describe('formatReviewInterval', () => {
  test.each([
    [1, '1 min'],
    [6, '6 min'],
    [90, '1 hr 30 min'],
    [1440, '1 day'],
    [5760, '4 days'],
  ])('formats %i minutes as %s', (minutes, expected) => {
    expect(formatReviewInterval(minutes)).toBe(expected);
  });
});
