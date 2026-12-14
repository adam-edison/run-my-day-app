import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { Choice, ChoiceFieldProps, ChoiceSearch } from '../form.domain';
import { Button } from './Button.component';
import { ChoiceSearchField } from './ChoiceSearchField.component';
import { FormErrorMessage } from './FormErrorMessage.component';

export function ChoiceField({
  label,
  description,
  choices,
  selectedValue,
  emptyLabel,
  errorMessage = null,
  disabled,
  search,
  onChoose,
}: ChoiceFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const selected = choices.find(choice => choice.value === selectedValue);
  const valueLabel = selected?.label ?? emptyLabel;
  const shownChoices = toShownChoices(choices, search, searchText);

  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <View style={styles.text}>
          <ThemedText style={styles.label}>{label}</ThemedText>
          {description !== undefined && <ThemedText variant="muted">{description}</ThemedText>}
        </View>
        <Pressable
          role="button"
          aria-label={`${label}, ${valueLabel}`}
          disabled={disabled}
          style={[styles.button, disabled && styles.disabledButton]}
          onPress={() => {
            setSearchText('');
            setIsOpen(true);
          }}
        >
          <Text style={styles.value}>{valueLabel}</Text>
          <ChevronDown
            size={15}
            color={colors.foreground}
            strokeWidth={iconStrokeWidth}
            style={styles.chevron}
            aria-hidden
          />
        </Pressable>
      </View>
      <FormErrorMessage message={errorMessage} />
      <Dialog title={label} isOpen={isOpen} onClose={() => setIsOpen(false)}>
        {search !== undefined && (
          <ChoiceSearchField
            search={search}
            text={searchText}
            hasMatches={shownChoices.length > 0}
            onChangeText={setSearchText}
          />
        )}
        <ScrollView role="radiogroup" aria-label={label} style={styles.choices}>
          {shownChoices.map(choice => (
            <Pressable
              key={choice.value}
              role="radio"
              aria-checked={choice.value === selectedValue}
              style={[styles.choice, choice.value === selectedValue && styles.selectedChoice]}
              onPress={() => {
                setIsOpen(false);
                onChoose(choice.value);
              }}
            >
              <Text style={styles.choiceText}>{choice.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Button title="Cancel" onPress={() => setIsOpen(false)} />
      </Dialog>
    </View>
  );
}

function toShownChoices(
  choices: Choice[],
  search: ChoiceSearch | undefined,
  text: string
): Choice[] {
  if (search === undefined || text.trim() === '') {
    return choices;
  }

  return search.filter(text);
}

const useStyles = themedStyles((colors, sizes) => ({
  field: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    columnGap: spacing.xxl,
    paddingVertical: spacing.lg,
  },
  text: { flexShrink: 1, gap: 4, minWidth: 0 },
  label: { fontFamily: fontFamily.medium },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minWidth: 140,
    maxWidth: '100%',
    minHeight: sizes.inputHeight,
    paddingVertical: spacing.sm,
    paddingLeft: 18,
    paddingRight: 14,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  disabledButton: { opacity: 0.5 },
  chevron: { flexShrink: 0 },
  value: {
    flexShrink: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
  choices: { maxHeight: 360 },
  choice: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.row,
  },
  selectedChoice: { backgroundColor: colors.background },
  choiceText: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
}));
