import { filterTimeZoneChoices } from '@run-my-day/core/day-and-time';
import {
  automaticTimeZone,
  type DayAndTimeDraft,
  type TimeZoneOption,
} from '@run-my-day/core/day-and-time-screen';
import MonitorSmartphone from 'lucide-react-native/icons/monitor-smartphone';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChoiceOption } from '../../form/components/ChoiceOption.component';
import { ChoiceSearchField } from '../../form/components/ChoiceSearchField.component';
import { SettingValueButton } from '../../form/components/SettingValueButton.component';
import type { Choice } from '../../form/form.domain';
import { Sheet } from '../../layout/components/Sheet.component';
import { cardPadding } from '../../layout/layout.domain';
import { spacing } from '../../theme/theme.domain';
import type { TimeZoneRowProps } from '../day-and-time.domain';

export function TimeZoneRow({ options, draft, isDisabled, onChoose }: TimeZoneRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const selectedValue = toSelectedTimeZone(draft, options);
  const selected = options.find(option => option.timeZone === selectedValue);
  const search = {
    label: 'Search time zones',
    filter: (text: string) => filterTimeZoneChoices(options, text).map(toChoice),
    toNoMatchMessage: (text: string) => `No time zone matches "${text}".`,
  };
  const choices = search.filter(searchText);

  return (
    <>
      <SettingValueButton
        icon={MonitorSmartphone}
        label="Time zone"
        valueText={selected?.label ?? 'Choose a time zone'}
        popup="dialog"
        isOpen={isOpen}
        isDisabled={isDisabled}
        onPress={() => {
          setSearchText('');
          setIsOpen(true);
        }}
      />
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
        onClose={() => setIsOpen(false)}
      >
        <View role="radiogroup" aria-label="Time zone" style={styles.choices}>
          {choices.map(choice => (
            <ChoiceOption
              key={choice.value}
              choice={choice}
              isSelected={choice.value === selectedValue}
              isOneLine
              onChoose={value => {
                setIsOpen(false);
                onChoose(value);
              }}
            />
          ))}
        </View>
      </Sheet>
    </>
  );
}

function toChoice({ timeZone, label, isChoosable }: TimeZoneOption): Choice {
  return { value: timeZone, label, isDisabled: !isChoosable };
}

function toSelectedTimeZone(draft: DayAndTimeDraft, options: TimeZoneOption[]): string | null {
  const followsDevice = options.some(option => option.timeZone === automaticTimeZone);
  const isAutomatic =
    draft.timeZoneMode === 'automatic' && draft.timeZone !== null && followsDevice;
  return isAutomatic ? automaticTimeZone : draft.timeZone;
}

const styles = StyleSheet.create({
  search: { gap: spacing.sm, paddingHorizontal: cardPadding, paddingBottom: spacing.sm },
  choices: { paddingBottom: spacing.sm },
});
