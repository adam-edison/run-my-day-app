import { type ColorSchemeName, type ThemeChoice, themeChoices } from './theme.domain';

export function toColorSchemeName(
  choice: ThemeChoice,
  deviceColorScheme: ColorSchemeName
): ColorSchemeName {
  return choice === 'system' ? deviceColorScheme : choice;
}

export function toThemeChoice(storedChoice: string | null): ThemeChoice {
  return themeChoices.find(choice => choice === storedChoice) ?? 'system';
}
