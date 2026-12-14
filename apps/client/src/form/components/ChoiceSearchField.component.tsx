import Search from 'lucide-react-native/icons/search';
import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { ChoiceSearchFieldProps } from '../form.domain';
import { FormField } from './FormField.component';

export function ChoiceSearchField({
  search,
  text,
  hasMatches,
  onChangeText,
}: ChoiceSearchFieldProps) {
  const colors = useThemeColors();
  const searchedText = text.trim();
  const isNoMatchShown = searchedText !== '' && !hasMatches;
  const noMatchMessage = isNoMatchShown ? search.toNoMatchMessage(searchedText) : null;

  useEffect(() => {
    if (noMatchMessage !== null && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(noMatchMessage);
    }
  }, [noMatchMessage]);

  return (
    <>
      <FormField
        label={search.label}
        isLabelShown={false}
        isRequired={false}
        placeholder={search.label}
        value={text}
        autoCapitalize="none"
        autoCorrect={false}
        leading={
          <Search
            size={17}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        }
        onChangeText={onChangeText}
      />
      {noMatchMessage !== null && (
        <ThemedText variant="muted" aria-live="polite">
          {noMatchMessage}
        </ThemedText>
      )}
    </>
  );
}
