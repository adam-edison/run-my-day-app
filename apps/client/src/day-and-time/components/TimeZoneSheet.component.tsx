import { filterTimeZoneChoices } from '@run-my-day/core/day-and-time';
import type { TimeZoneOption } from '@run-my-day/core/day-and-time-screen';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChoiceOption } from '../../form/components/ChoiceOption.component';
import { ChoiceSearchField } from '../../form/components/ChoiceSearchField.component';
import type { Choice } from '../../form/form.domain';
import { Sheet } from '../../layout/components/Sheet.component';
import { cardPadding } from '../../layout/layout.domain';
import { spacing } from '../../theme/theme.domain';
import type { TimeZoneSheetProps } from '../day-and-time.domain';

const search = {
  label: 'Search time zones',
  toNoMatchMessage: (text: string) => `No time zone matches "${text}".`,
};

export function TimeZoneSheet({
  options,
  selectedValue,
  isOpen,
  onChoose,
  onClose,
}: TimeZoneSheetProps) {
  const [searchText, setSearchText] = useState('');
  const choices = filterTimeZoneChoices(options, searchText).map(toChoice);

  return (
    <Sheet
      title="Time zone"
      isTall
      isOpen={isOpen}
      header={
        <View style={styles.search}>
          <ChoiceSearchField
            search={search}
            text={searchText}
            hasMatches={choices.length > 0}
            hasIcon={false}
            onChangeText={setSearchText}
          />
        </View>
      }
      onClose={() => {
        setSearchText('');
        onClose();
      }}
    >
      <View role="radiogroup" aria-label="Time zone" style={styles.choices}>
        {choices.map(choice => (
          <ChoiceOption
            key={choice.value}
            choice={choice}
            isSelected={choice.value === selectedValue}
            isOneLine
            onChoose={value => {
              setSearchText('');
              onClose();
              onChoose(value);
            }}
          />
        ))}
      </View>
    </Sheet>
  );
}

function toChoice({ timeZone, label, isChoosable }: TimeZoneOption): Choice {
  return { value: timeZone, label, isDisabled: !isChoosable };
}

const styles = StyleSheet.create({
  search: { gap: spacing.sm, paddingHorizontal: cardPadding, paddingBottom: spacing.sm },
  choices: { paddingBottom: spacing.sm },
});
