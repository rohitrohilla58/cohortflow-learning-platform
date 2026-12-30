export type QuizOption = { id: string; isCorrect: boolean };
export type QuizQuestion = { id: string; kind: string; points: number; options: QuizOption[] };

export function scoreQuiz(questions: QuizQuestion[], answers: Record<string, string | string[]>) {
  let score = 0;
  let correctCount = 0;
  const maximum = questions.reduce((sum, question) => sum + question.points, 0);
  for (const question of questions) {
    const expected = question.options.filter((option) => option.isCorrect).map((option) => option.id).sort();
    const answer = answers[question.id];
    const selected = (Array.isArray(answer) ? answer : answer ? [answer] : []).sort();
    const correct = question.kind === 'MULTIPLE'
      ? expected.length === selected.length && expected.every((id, index) => id === selected[index])
      : expected.length === 1 && selected.length === 1 && expected[0] === selected[0];
    if (correct) { score += question.points; correctCount += 1; }
  }
  return { score, maximum, correctCount };
}
