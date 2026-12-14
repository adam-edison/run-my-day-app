import type { TimeZoneChoice } from './day-and-time.domain';

const combiningMarks = /[\u0300-\u036f]/g;

const spaces = /\s+/g;

const letterOrDigit = /[a-z0-9]/;

export function filterTimeZoneChoices<Choice extends TimeZoneChoice>(
  choices: Choice[],
  search: string
): Choice[] {
  const searchText = toSearchText(search);
  const query = searchText.replace(spaces, '');

  if (query === '') {
    return choices;
  }

  return choices.filter(choice => choice.searchTerms.some(term => isMatch(query, term)));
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
