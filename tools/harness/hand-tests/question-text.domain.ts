const QUESTION_END = /\?(?=[\s"')*]|$)/;
const SENTENCE_BREAK = /\n|(?<=[.!?]\**)\s+/;
const MERGE_QUESTION = /^\W*(can|could|will|would) you (please )?((review|approve) and )?merge\b/i;
const ADDRESS_ONLY = /^\W*https?:\/\/\S+$/;
const TEST_REQUEST = /^please test #\d+: \S+$/i;
const WAIT_START =
  /^\W*(you can wait|please wait|you (do not|don['’]t) (need|have) to do anything)\b/i;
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

export function isTellingToWait(text: string): boolean {
  return WAIT_START.test(text);
}

export function isRepeatedIn(text: string, newerText: string): boolean {
  const newerParagraphs = splitParagraphs(newerText);
  return splitParagraphs(text).every(paragraph => newerParagraphs.includes(paragraph));
}

function splitParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map(paragraph => paragraph.trim());
}

function splitSentences(text: string): string[] {
  return text.split(SENTENCE_BREAK).filter(sentence => sentence.trim() !== '');
}
