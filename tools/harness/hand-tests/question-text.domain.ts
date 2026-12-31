const QUESTION_END = /\?(?=[\s"')*]|$)/;
const SENTENCE_BREAK = /\n|(?<=[.!?]\**)\s+/;
const MERGE_QUESTION = /^\W*(can|could|will|would) you (please )?((review|approve) and )?merge\b/i;
const ADDRESS_ONLY = /^\W*https?:\/\/\S+$/;
const TEST_REQUEST = /^please test #\d+: \S+$/i;
const TAKEN_BACK = /^\W*I take my question back\b/im;

export function hasQuestion(text: string): boolean {
  return QUESTION_END.test(text);
}

export function isTakingQuestionBack(text: string): boolean {
  return TAKEN_BACK.test(text);
}

export function isMergeQuestion(text: string): boolean {
  const questions = splitSentences(text).filter(hasQuestion);
  return questions.length > 0 && questions.every(question => MERGE_QUESTION.test(question));
}

export function isOnlyMergeRequest(text: string): boolean {
  return splitSentences(text).every(
    sentence => MERGE_QUESTION.test(sentence) || ADDRESS_ONLY.test(sentence)
  );
}

export function isOnlyTestRequest(text: string): boolean {
  return TEST_REQUEST.test(text.trim());
}

function splitSentences(text: string): string[] {
  return text.split(SENTENCE_BREAK).filter(sentence => sentence.trim() !== '');
}
