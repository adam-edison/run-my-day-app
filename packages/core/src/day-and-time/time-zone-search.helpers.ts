import type { TimeZoneChoice } from './day-and-time.domain';

const combiningMarks = /[\u0300-\u036f]/g;

const spaces = /\s+/g;

const letterOrDigit = /[a-z0-9]/;

const offsetQuery = /^(?:gmt|utc)?(?:([+-]?)(\d{1,2})(?::(\d{2}))?)?$/;

const MINUTES_PER_HOUR = 60;

export function filterTimeZoneChoices<Option extends TimeZoneChoice>(
  choices: Option[],
  search: string
): Option[] {
  const searchText = toSearchText(search);
  const query = searchText.replace(spaces, '');

  if (query === '') {
    return choices;
  }

  const match = offsetQuery.exec(query);

  if (match !== null) {
    const offsetInMinutes = toOffsetInMinutes(match);
    return choices.filter(choice => choice.offsetInMinutes === offsetInMinutes);
  }

  return choices.filter(choice => choice.searchTerms.some(term => isMatch(query, term)));
}

function toOffsetInMinutes([, sign = '', hours = '0', minutes = '0']: RegExpExecArray): number {
  const minutesAway = Number(hours) * MINUTES_PER_HOUR + Number(minutes);
  return sign === '-' ? -minutesAway : minutesAway;
}

function toSearchText(text: string): string {
  return text.normalize('NFD').replace(combiningMarks, '').toLowerCase();
}

function isMatch(query: string, term: string): boolean {
  const termText = toSearchText(term);
  const [firstCharacter = '', ...laterCharacters] = query;
  let position = findWordStart(termText, firstCharacter);

  for (const character of laterCharacters) {
    if (position === -1) {
      return false;
    }

    position = termText.indexOf(character, position + 1);
  }

  return position !== -1;
}

function findWordStart(text: string, character: string): number {
  let index = text.indexOf(character);

  while (index > 0 && isLetterOrDigit(text, index - 1)) {
    index = text.indexOf(character, index + 1);
  }

  return index;
}

function isLetterOrDigit(text: string, index: number): boolean {
  const character = text.charAt(index);
  return letterOrDigit.test(character);
}
