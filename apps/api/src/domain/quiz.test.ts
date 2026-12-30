import { describe, expect, it } from 'vitest';
import { scoreQuiz } from './quiz.js';

describe('scoreQuiz', () => {
  const questions = [
    { id: 'q1', kind: 'SINGLE', points: 2, options: [{ id: 'a', isCorrect: true }, { id: 'b', isCorrect: false }] },
    { id: 'q2', kind: 'MULTIPLE', points: 3, options: [{ id: 'c', isCorrect: true }, { id: 'd', isCorrect: true }, { id: 'e', isCorrect: false }] },
  ];
  it('scores exact single and multiple-choice answers', () => {
    expect(scoreQuiz(questions, { q1: 'a', q2: ['d', 'c'] })).toEqual({ score: 5, maximum: 5, correctCount: 2 });
  });
  it('does not award partial credit for an incorrect multiple-answer set', () => {
    expect(scoreQuiz(questions, { q1: 'a', q2: ['c', 'e'] })).toEqual({ score: 2, maximum: 5, correctCount: 1 });
  });
});
