const QUICK_ANSWERS = [
  { question: /should i build (?:this|it)\?|write "build"/i, answer: 'Build it' },
  { question: /is one of these (?:choices|assumptions) wrong\?/i, answer: 'Nothing is wrong' },
];

export function readQuickAnswer(text: string): string | undefined {
  return QUICK_ANSWERS.find(({ question }) => question.test(text))?.answer;
}
