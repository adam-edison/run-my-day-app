import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Play from 'lucide-react-native/icons/play';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { cardPadding } from '../../layout/layout.domain';
import { useSettledStart } from '../hooks/use-settled-start.hook';
import type { RunStartInput } from '../routine-run.domain';

const looks = {
  start: { title: 'Start this step now', icon: Play },
  open: { title: 'Open', icon: ChevronUp },
  resume: { title: 'Resume', icon: Play },
};

export function StepStartButton(input: RunStartInput) {
  const { action, isBusy, canPress, onPress } = useSettledStart(input);

  return (
    <View style={styles.space}>
      <Button
        {...looks[action]}
        aria-busy={isBusy}
        disabled={!canPress || isBusy}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({ space: { padding: cardPadding } });
