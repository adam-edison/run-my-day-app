const QUESTION_END = /\?(?=[\s"')*]|$)/;
const SENTENCE_BREAK = /\n|(?<=[.!?]\**)\s+/;
const MERGE_QUESTION = /^\W*(can|could|will|would) you (please )?((review|approve) and )?merge\b/i;

export function hasQuestion(text: string): boolean {
  return QUESTION_END.test(text);
}

export function isMergeQuestion(text: string): boolean {
  const questions = text.split(SENTENCE_BREAK).filter(hasQuestion);
  return questions.length > 0 && questions.every(question => MERGE_QUESTION.test(question));
}
