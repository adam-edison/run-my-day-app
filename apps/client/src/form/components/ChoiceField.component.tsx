import ChevronDown from 'lucide-react-native/icons/chevron-down';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { ChoiceFieldProps } from '../form.domain';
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
  clear,
  isDense,
  onChoose,
}: ChoiceFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const selected = choices.find(choice => choice.value === selectedValue);
  const valueLabel = selected?.label ?? emptyLabel;
  const shownChoices = search === undefined ? choices : search.filter(searchText);

  return (
    <View style={styles.field}>
      <View style={[styles.row, isDense && styles.denseRow]}>
        <View style={styles.text}>
          <ThemedText style={styles.label}>{label}</ThemedText>
          {description !== undefined && <ThemedText variant="muted">{description}</ThemedText>}
        </View>
        <View style={[styles.button, disabled && styles.disabledButton]}>
          <Pressable
            role="button"
            aria-label={`${label}, ${valueLabel}`}
            disabled={disabled}
            style={styles.open}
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
          {clear !== undefined && (
            <Pressable
              role="button"
              aria-label={clear.label}
              disabled={disabled}
              style={styles.clear}
              onPress={clear.onPress}
            >
              <X
                size={15}
                color={colors.mutedForeground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            </Pressable>
          )}
        </View>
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
  denseRow: { paddingVertical: 0 },
  text: { flexShrink: 1, gap: 4, minWidth: 0 },
  label: { fontFamily: fontFamily.medium },
  button: {
    flexDirection: 'row',
    alignItems: 'stretch',
    flexShrink: 1,
    minWidth: 140,
    maxWidth: '100%',
    minHeight: sizes.inputHeight,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  disabledButton: { opacity: 0.5 },
  chevron: { flexShrink: 0 },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexShrink: 1,
    flexGrow: 1,
    gap: 10,
    paddingVertical: spacing.sm,
    paddingLeft: 18,
    paddingRight: 14,
  },
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    borderLeftWidth: 1,
    borderLeftColor: colors.input,
  },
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
