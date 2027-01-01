import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChoiceOption } from '../../form/components/ChoiceOption.component';
import type { ViewElement } from '../../layout/layout.domain';
import { spacing } from '../../theme/theme.domain';
import type { CalendarChoicesProps } from '../due.domain';

export function CalendarChoices({ label, choices, canFocus, onChoose }: CalendarChoicesProps) {
  const focusedRef = useRef<ViewElement>(null);
  const focusedChoice = choices.find(({ isShown }) => isShown) ?? choices[0];

  useEffect(() => {
    if (canFocus) {
      focusedRef.current?.focus();
    }
  }, [canFocus]);

  return (
    <View role="radiogroup" aria-label={label} style={styles.choices}>
      {choices.map(choice => (
        <ChoiceOption
          key={choice.value}
          choice={choice}
          isSelected={choice.isShown}
          optionRef={choice === focusedChoice ? focusedRef : undefined}
          onChoose={onChoose}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  choices: { paddingBottom: spacing.sm },
});
