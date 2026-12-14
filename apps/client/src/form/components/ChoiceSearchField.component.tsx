import Search from 'lucide-react-native/icons/search';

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
      {isNoMatchShown && (
        <ThemedText variant="muted" aria-live="polite">
          {search.toNoMatchMessage(searchedText)}
        </ThemedText>
      )}
    </>
  );
}
