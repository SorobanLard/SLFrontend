import { describe, expect, it, vi } from 'vitest';
import { resolveQuizOrder, shuffleQuestions } from './quiz';

describe('shuffleQuestions', () => {
  it('uses the supplied random source without mutating the input', () => {
    const questions = Object.freeze(['A', 'B', 'C', 'D']);
    const random = vi.fn(() => 0);
    expect(shuffleQuestions(questions, random)).toEqual(['B', 'C', 'D', 'A']);
    expect(questions).toEqual(['A', 'B', 'C', 'D']);
    expect(random).toHaveBeenCalledTimes(3);
  });

  it('preserves duplicate entries and object identity', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const shuffled = shuffleQuestions([a, b, a], () => 0);
    expect(shuffled[0]).toBe(b);
    expect(shuffled[1]).toBe(a);
    expect(shuffled[2]).toBe(a);
  });

  it('copies empty and single-item arrays without drawing random numbers', () => {
    const random = vi.fn(() => 0);
    for (const input of [[], ['only']]) {
      const copy = shuffleQuestions(input, random);
      expect(copy).toEqual(input);
      expect(copy).not.toBe(input);
    }
    expect(random).not.toHaveBeenCalled();
  });
});

describe('resolveQuizOrder', () => {
  it('keeps the original reference when randomization is off', () => {
    const questions = [1, 2, 3];
    const random = vi.fn(() => 0);
    expect(resolveQuizOrder(questions, false, random)).toBe(questions);
    expect(random).not.toHaveBeenCalled();
  });

  it('shuffles only the current attempt when enabled', () => {
    const questions = [1, 2, 3];
    expect(resolveQuizOrder(questions, true, () => 0.5)).toEqual([1, 3, 2]);
    expect(questions).toEqual([1, 2, 3]);
  });

  it('skips randomization for fewer than two questions', () => {
    const random = vi.fn(() => 0);
    for (const questions of [[], [1]]) {
      expect(resolveQuizOrder(questions, true, random)).toBe(questions);
    }
    expect(random).not.toHaveBeenCalled();
  });
});
