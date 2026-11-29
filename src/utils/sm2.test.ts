import {
  calculateSm2Review,
  DEFAULT_SM2_STATE,
  ReviewQuality,
  type Sm2State,
} from './sm2';

function createState(overrides: Partial<Sm2State> = {}): Sm2State {
  return { ...DEFAULT_SM2_STATE, ...overrides };
}

function reviewDate(): Date {
  return new Date(2026, 0, 15, 10, 30, 45, 123);
}

describe('calculateSm2Review', () => {
  describe('successful reviews', () => {
    test.each([
      {
        quality: ReviewQuality.Hard,
        easeFactor: 2.36,
        interval: 6,
        dueDate: new Date(2026, 0, 15, 10, 36, 45, 123),
      },
      {
        quality: ReviewQuality.Good,
        easeFactor: 2.5,
        interval: 10,
        dueDate: new Date(2026, 0, 15, 10, 40, 45, 123),
      },
      {
        quality: ReviewQuality.Easy,
        easeFactor: 2.6,
        interval: 5760,
        dueDate: new Date(2026, 0, 19, 10, 30, 45, 123),
      },
    ])(
      'schedules the first successful review for quality $quality',
      ({ quality, easeFactor, interval, dueDate }) => {
        const state = createState();
        const reviewedAt = reviewDate();

        const result = calculateSm2Review(state, quality, reviewedAt);

        expect(result).toEqual({
          interval,
          repetition: 1,
          easeFactor: expect.closeTo(easeFactor, 10),
          quality,
          dueDate,
          lastReviewedAt: reviewedAt,
        });
      }
    );

    it('uses a one-day interval for the second successful review', () => {
      const state = createState({
        interval: 10,
        repetition: 1,
        easeFactor: 2.6,
      });

      const result = calculateSm2Review(
        state,
        ReviewQuality.Easy,
        reviewDate()
      );

      expect(result.interval).toBe(1440);
      expect(result.repetition).toBe(2);
      expect(result.easeFactor).toBeCloseTo(2.7, 10);
      expect(result.dueDate).toEqual(new Date(2026, 0, 16, 10, 30, 45, 123));
    });

    it('advances through consecutive successful reviews using the previous ease factor', () => {
      const initialState = createState();
      const reviewedAt = reviewDate();

      const first = calculateSm2Review(
        initialState,
        ReviewQuality.Easy,
        reviewedAt
      );
      const second = calculateSm2Review(
        first,
        ReviewQuality.Easy,
        first.dueDate
      );
      const third = calculateSm2Review(
        second,
        ReviewQuality.Easy,
        second.dueDate
      );
      const fourth = calculateSm2Review(
        third,
        ReviewQuality.Easy,
        third.dueDate
      );

      expect([
        first.interval,
        second.interval,
        third.interval,
        fourth.interval,
      ]).toEqual([5760, 1440, 3888, 10886]);
      expect([
        first.repetition,
        second.repetition,
        third.repetition,
        fourth.repetition,
      ]).toEqual([1, 2, 3, 4]);
      expect(first.easeFactor).toBeCloseTo(2.6, 10);
      expect(second.easeFactor).toBeCloseTo(2.7, 10);
      expect(third.easeFactor).toBeCloseTo(2.8, 10);
      expect(fourth.easeFactor).toBeCloseTo(2.9, 10);
      expect(fourth.dueDate).toEqual(new Date(2026, 0, 30, 16, 44, 45, 123));
    });
  });

  describe('quality ratings', () => {
    test.each([
      {
        quality: ReviewQuality.Again,
        easeFactor: 1.7,
        repetition: 0,
        interval: 1,
      },
      {
        quality: ReviewQuality.Hard,
        easeFactor: 2.36,
        repetition: 5,
        interval: 25,
      },
      {
        quality: ReviewQuality.Good,
        easeFactor: 2.5,
        repetition: 5,
        interval: 25,
      },
      {
        quality: ReviewQuality.Easy,
        easeFactor: 2.6,
        repetition: 5,
        interval: 25,
      },
    ])(
      'updates ease factor and progress for quality $quality',
      ({ quality, easeFactor, repetition, interval }) => {
        const state = createState({ interval: 10, repetition: 4 });

        const result = calculateSm2Review(state, quality, reviewDate());

        expect(result.quality).toBe(quality);
        expect(result.easeFactor).toBeCloseTo(easeFactor, 10);
        expect(result.repetition).toBe(repetition);
        expect(result.interval).toBe(interval);
      }
    );
  });

  describe('failed reviews and recovery', () => {
    it('resets an established review sequence after Again', () => {
      const state = createState({ interval: 30, repetition: 7 });
      const reviewedAt = reviewDate();

      const result = calculateSm2Review(state, ReviewQuality.Again, reviewedAt);

      expect(result.repetition).toBe(0);
      expect(result.interval).toBe(1);
      expect(result.dueDate).toEqual(new Date(2026, 0, 15, 10, 31, 45, 123));
      expect(result.lastReviewedAt).toEqual(reviewedAt);
    });

    it('restarts initial intervals after a failed review', () => {
      const state = createState({ interval: 30, repetition: 7 });

      const failed = calculateSm2Review(
        state,
        ReviewQuality.Again,
        reviewDate()
      );
      const recovered = calculateSm2Review(
        failed,
        ReviewQuality.Good,
        failed.dueDate
      );
      const secondSuccess = calculateSm2Review(
        recovered,
        ReviewQuality.Good,
        recovered.dueDate
      );

      expect(failed.easeFactor).toBeCloseTo(1.7, 10);
      expect(recovered.repetition).toBe(1);
      expect(recovered.interval).toBe(10);
      expect(recovered.easeFactor).toBeCloseTo(1.7, 10);
      expect(secondSuccess.repetition).toBe(2);
      expect(secondSuccess.interval).toBe(1440);
      expect(secondSuccess.easeFactor).toBeCloseTo(1.7, 10);
      expect(secondSuccess.dueDate).toEqual(
        new Date(2026, 0, 16, 10, 41, 45, 123)
      );
    });

    it('keeps progress reset across repeated failures', () => {
      const state = createState({ interval: 30, repetition: 7 });

      const first = calculateSm2Review(
        state,
        ReviewQuality.Again,
        reviewDate()
      );
      const second = calculateSm2Review(
        first,
        ReviewQuality.Again,
        first.dueDate
      );

      expect(second.repetition).toBe(0);
      expect(second.interval).toBe(1);
      expect(second.easeFactor).toBe(1.3);
      expect(second.dueDate).toEqual(new Date(2026, 0, 15, 10, 32, 45, 123));
    });
  });

  describe('rating to SM-2 quality mapping', () => {
    test.each([
      {
        name: 'Again',
        quality: ReviewQuality.Again,
        easeFactor: 1.7,
        repetition: 0,
        interval: 1,
      },
      {
        name: 'Hard',
        quality: ReviewQuality.Hard,
        easeFactor: 2.36,
        repetition: 1,
        interval: 6,
      },
      {
        name: 'Good',
        quality: ReviewQuality.Good,
        easeFactor: 2.5,
        repetition: 1,
        interval: 10,
      },
      {
        name: 'Easy',
        quality: ReviewQuality.Easy,
        easeFactor: 2.6,
        repetition: 1,
        interval: 5760,
      },
    ])(
      'maps $name rating before scheduling',
      ({ quality, easeFactor, repetition, interval }) => {
        const state = createState();

        const result = calculateSm2Review(state, quality, reviewDate());

        expect(result.quality).toBe(quality);
        expect(result.easeFactor).toBeCloseTo(easeFactor, 10);
        expect(result.repetition).toBe(repetition);
        expect(result.interval).toBe(interval);
      }
    );
  });

  describe('ease factor and interval boundaries', () => {
    test.each([ReviewQuality.Again, ReviewQuality.Hard, ReviewQuality.Good])(
      'does not let ease factor drop below 1.3 for rating %s',
      (quality) => {
        const state = createState({ easeFactor: 1.3 });

        const result = calculateSm2Review(state, quality, reviewDate());

        expect(result.easeFactor).toBe(1.3);
      }
    );

    it('allows ease factor to increase from the lower bound', () => {
      const state = createState({ easeFactor: 1.3 });

      const result = calculateSm2Review(
        state,
        ReviewQuality.Easy,
        reviewDate()
      );

      expect(result.easeFactor).toBeCloseTo(1.4, 10);
    });

    test.each([
      { interval: 6, easeFactor: 1.4, expected: 8 },
      { interval: 3, easeFactor: 2.5, expected: 8 },
      { interval: 6, easeFactor: 1.3, expected: 8 },
      { interval: 0, easeFactor: 2.5, expected: 1 },
      { interval: -5, easeFactor: 2.5, expected: 1 },
    ])(
      'rounds and bounds interval $interval with ease factor $easeFactor to $expected minutes',
      ({ interval, easeFactor, expected }) => {
        const state = createState({ interval, easeFactor, repetition: 2 });

        const result = calculateSm2Review(
          state,
          ReviewQuality.Good,
          reviewDate()
        );

        expect(result.interval).toBe(expected);
        expect(result.repetition).toBe(3);
      }
    );
  });

  describe('review dates', () => {
    test.each([
      {
        name: 'month end',
        quality: ReviewQuality.Good,
        reviewedAt: new Date(2026, 0, 31, 23, 55, 45, 123),
        dueDate: new Date(2026, 1, 1, 0, 5, 45, 123),
      },
      {
        name: 'year end',
        quality: ReviewQuality.Good,
        reviewedAt: new Date(2026, 11, 31, 23, 55, 45, 123),
        dueDate: new Date(2027, 0, 1, 0, 5, 45, 123),
      },
      {
        name: 'leap day',
        quality: ReviewQuality.Easy,
        reviewedAt: new Date(2028, 1, 28, 10, 30, 45, 123),
        dueDate: new Date(2028, 2, 3, 10, 30, 45, 123),
      },
      {
        name: 'non-leap February',
        quality: ReviewQuality.Easy,
        reviewedAt: new Date(2026, 1, 28, 10, 30, 45, 123),
        dueDate: new Date(2026, 2, 4, 10, 30, 45, 123),
      },
    ])(
      'applies review intervals across $name',
      ({ quality, reviewedAt, dueDate }) => {
        const state = createState();

        const result = calculateSm2Review(state, quality, reviewedAt);

        expect(result.dueDate).toEqual(dueDate);
        expect(result.lastReviewedAt).toEqual(reviewedAt);
      }
    );

    test.each([
      {
        name: 'the March clock-change date',
        reviewedAt: new Date(2026, 2, 28, 23, 55),
      },
      {
        name: 'the October clock-change date',
        reviewedAt: new Date(2026, 9, 24, 23, 55),
      },
    ])('adds elapsed minutes across $name', ({ reviewedAt }) => {
      const state = createState();

      const result = calculateSm2Review(state, ReviewQuality.Good, reviewedAt);

      expect(result.dueDate.getTime() - reviewedAt.getTime()).toBe(10 * 60_000);
      expect(result.lastReviewedAt).toEqual(reviewedAt);
    });

    it('uses the current time when reviewedAt is omitted', () => {
      const state = createState();
      const now = reviewDate();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      try {
        const result = calculateSm2Review(state, ReviewQuality.Good);

        expect(result.lastReviewedAt).toEqual(now);
        expect(result.dueDate).toEqual(new Date(2026, 0, 15, 10, 40, 45, 123));
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('input independence', () => {
    it('does not mutate the input state or review date', () => {
      const state = Object.freeze(createState({ interval: 6, repetition: 2 }));
      const reviewedAt = reviewDate();

      const result = calculateSm2Review(state, ReviewQuality.Easy, reviewedAt);

      expect(state).toEqual({ interval: 6, repetition: 2, easeFactor: 2.5 });
      expect(reviewedAt).toEqual(new Date(2026, 0, 15, 10, 30, 45, 123));
      expect(result).not.toBe(state);
      expect(result.dueDate).toEqual(new Date(2026, 0, 15, 10, 45, 45, 123));
      expect(result.lastReviewedAt).not.toBe(reviewedAt);
      expect(result.dueDate).not.toBe(reviewedAt);
      expect(result.dueDate).not.toBe(result.lastReviewedAt);
    });

    it('returns independent results when called with the same inputs', () => {
      const state = createState();
      const reviewedAt = reviewDate();
      const first = calculateSm2Review(state, ReviewQuality.Good, reviewedAt);
      const second = calculateSm2Review(state, ReviewQuality.Good, reviewedAt);

      first.dueDate.setFullYear(2000);
      first.lastReviewedAt.setFullYear(2000);

      expect(second).toEqual({
        interval: 10,
        repetition: 1,
        easeFactor: 2.5,
        quality: ReviewQuality.Good,
        dueDate: new Date(2026, 0, 15, 10, 40, 45, 123),
        lastReviewedAt: new Date(2026, 0, 15, 10, 30, 45, 123),
      });
      expect(reviewedAt).toEqual(new Date(2026, 0, 15, 10, 30, 45, 123));
    });
  });
});
