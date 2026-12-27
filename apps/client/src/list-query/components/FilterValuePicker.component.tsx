import { hasListValue, toFoundListValues } from '@run-my-day/core/list-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChoiceSearchField } from '../../form/components/ChoiceSearchField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { PageList } from '../../navigation/components/PageList.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import type { FilterValuePickerProps } from '../list-query.domain';
import { FilterValueRow } from './FilterValueRow.component';

const desktopListHeight = 420;

export function FilterValuePicker({
  title,
  values,
  chosenValues,
  onToggle,
  onClose,
}: FilterValuePickerProps) {
  const isPhone = useScreenSizeName() === 'phone';
  const [searchText, setSearchText] = useState('');
  const foundValues = toFoundListValues(values, searchText);

  return (
    <Dialog title={title} isOpen isFullScreenOnPhone onClose={onClose}>
      {values.length === 0 ? (
        <ThemedText variant="muted">There are no values to choose.</ThemedText>
      ) : (
        <>
          <ChoiceSearchField
            search={{
              label: 'Search values',
              toNoMatchMessage: text => `No value matches "${text}".`,
            }}
            text={searchText}
            hasIcon
            hasMatches={foundValues.length > 0}
            hasIcon
            onChangeText={setSearchText}
          />
          <View style={isPhone ? styles.phoneList : styles.desktopList}>
            <PageList
              label="Values"
              itemHeight={rowMinHeight}
              data={foundValues}
              scrollResetKey={searchText}
              keyExtractor={value => value}
              renderItem={value => (
                <FilterValueRow
                  value={value}
                  isChosen={hasListValue(chosenValues, value)}
                  onToggle={() => onToggle(value)}
                />
              )}
            />
          </View>
        </>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  phoneList: { flex: 1, minHeight: 0 },
  desktopList: { height: desktopListHeight },
});
