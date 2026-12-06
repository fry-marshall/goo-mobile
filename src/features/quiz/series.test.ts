import { QUIZ_QUESTIONS, QUIZ_ROUND } from '@/features/quiz/questions';
import { QUIZ_SERIES } from '@/features/quiz/series';

describe('11. Highway code — the 5 series', () => {
  it('has 5 series, numbered 1 to 5', () => {
    expect(QUIZ_SERIES.map((series) => series.id)).toEqual([1, 2, 3, 4, 5]);
  });

  it('puts every question of the app in exactly one series', () => {
    const ids = QUIZ_SERIES.flatMap((series) => series.questionIds);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(QUIZ_QUESTIONS.map((question) => question.id).sort());
  });

  it('has enough questions in each series for a quiz of 8', () => {
    expect(QUIZ_ROUND).toBe(8);
    for (const series of QUIZ_SERIES) {
      expect(series.questionIds.length).toBeGreaterThanOrEqual(QUIZ_ROUND);
    }
  });

  it('teaches 5 or 6 things in each lesson, each with a picture, a title and a text', () => {
    for (const series of QUIZ_SERIES) {
      expect(series.lesson.length).toBeGreaterThanOrEqual(5);
      expect(series.lesson.length).toBeLessThanOrEqual(6);
      for (const card of series.lesson) {
        expect(card.visuals.length).toBeGreaterThanOrEqual(1);
        expect(card.title).not.toBe('');
        expect(card.text).not.toBe('');
      }
    }
  });

  it('no longer says 50 km/h in town (Shallmar, 6/12)', () => {
    expect(QUIZ_QUESTIONS.some((question) => question.id === 'speed-town')).toBe(false);
    const texts = [
      ...QUIZ_QUESTIONS.flatMap((question) => [
        question.question,
        question.explanation,
        ...question.answers.map((answer) => answer.label),
      ]),
      ...QUIZ_SERIES.flatMap((series) => series.lesson.map((card) => card.text)),
    ];
    expect(texts.filter((text) => /50 km\/h/.test(text) && /ville/i.test(text))).toEqual([]);
  });
});
