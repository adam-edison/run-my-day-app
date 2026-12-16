import ChevronDown from 'lucide-react-native/icons/chevron-down';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { Choice, ChoiceFieldProps } from '../form.domain';
import { Button } from './Button.component';
import { ChoiceFieldLabel } from './ChoiceFieldLabel.component';
import { ChoiceSearchField } from './ChoiceSearchField.component';
import { useChoiceAfterClose } from '../hooks/use-choice-after-close.hook';
import { FormErrorMessage } from './FormErrorMessage.component';

export function ChoiceField({
  label,
  buttonRef,
  isLabelShown,
  description,
  choices,
  selectedValue,
  emptyLabel,
  errorMessage = null,
  disabled,
  search,
  clear,
  isStacked,
  isOneLine,
  shownValue,
  isChosenAfterClose = false,
  onChoose,
}: ChoiceFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const choice = useChoiceAfterClose(onChoose, isChosenAfterClose);
  const boxLabel = shownValue ?? toValueLabel(choices, selectedValue, emptyLabel);
  const shownChoices = search === undefined ? choices : search.filter(searchText);
  const lineLimit = toLineLimit(isOneLine);

  return (
    <View style={styles.field}>
      <View style={[styles.row, isStacked && styles.stackedRow]}>
        {isLabelShown !== false && <ChoiceFieldLabel label={label} description={description} />}
        <View style={[styles.button, disabled && styles.disabledButton]}>
          <Pressable
            ref={buttonRef}
            role="button"
            aria-label={`${label}, ${boxLabel}`}
            disabled={disabled}
            style={styles.open}
            onPress={() => {
              setSearchText('');
              setIsOpen(true);
            }}
          >
            <Text style={styles.value} numberOfLines={lineLimit}>
              {boxLabel}
            </Text>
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
      <Dialog
        title={label}
        isOpen={isOpen}
        onDismiss={choice.applyChoice}
        onClose={() => setIsOpen(false)}
      >
        {search !== undefined && (
          <ChoiceSearchField
            search={search}
            text={searchText}
            hasMatches={shownChoices.length > 0}
            onChangeText={setSearchText}
          />
        )}
        <ScrollView role="radiogroup" aria-label={label} style={styles.choices}>
          {shownChoices.map(option => (
            <Pressable
              key={option.value}
              role="radio"
              aria-checked={option.value === selectedValue}
              style={[styles.choice, option.value === selectedValue && styles.selectedChoice]}
              onPress={() => {
                setIsOpen(false);
                choice.choose(option.value);
              }}
            >
              <Text style={styles.choiceText} numberOfLines={lineLimit}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Button title="Cancel" onPress={() => setIsOpen(false)} />
      </Dialog>
    </View>
  );
}

function toLineLimit(isOneLine: boolean | undefined): number | undefined {
  return isOneLine === true ? 1 : undefined;
}

function toValueLabel(choices: Choice[], selectedValue: string | null, emptyLabel: string) {
  const selected = choices.find(choice => choice.value === selectedValue);
  return selected?.label ?? emptyLabel;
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
  stackedRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    paddingVertical: 0,
    rowGap: spacing.xs,
  },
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
