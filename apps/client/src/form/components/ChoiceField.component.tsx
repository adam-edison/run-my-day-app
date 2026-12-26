import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { Choice, ChoiceFieldProps } from '../form.domain';
import { Button } from './Button.component';
import { ChoiceFieldLabel } from './ChoiceFieldLabel.component';
import { ChoiceOption } from './ChoiceOption.component';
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
  isOneLine,
  onChoose,
}: ChoiceFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const boxLabel = toValueLabel(choices, selectedValue, emptyLabel);
  const shownChoices = search === undefined ? choices : search.filter(searchText);
  const lineLimit = toLineLimit(isOneLine);

  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <ChoiceFieldLabel label={label} description={description} />
        <View style={[styles.button, disabled && styles.disabledButton]}>
          <Pressable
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
          {shownChoices.map(option => (
            <ChoiceOption
              key={option.value}
              choice={option}
              isSelected={option.value === selectedValue}
              isOneLine={isOneLine}
              onChoose={value => {
                setIsOpen(false);
                onChoose(value);
              }}
            />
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
  button: {
    flexDirection: 'row',
    alignItems: 'stretch',
    flexShrink: 1,
    minWidth: 140,
    maxWidth: '100%',
    minHeight: sizes.inputHeight,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  disabledButton: { opacity: 0.42 },
  chevron: { flexShrink: 0 },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexShrink: 1,
    flexGrow: 1,
    gap: 10,
    paddingVertical: spacing.sm,
    paddingLeft: 12,
    paddingRight: 10,
  },
  value: {
    flexShrink: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
  choices: { maxHeight: 360 },
}));
