import { ScrollView } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useRunsElsewhere } from '../hooks/use-run-elsewhere.hook';
import { RunElsewhereBar } from './RunElsewhereBar.component';

const BAR_HEIGHT = 44;
const MOST_BARS_SHOWN = 3;

export function RunElsewhereBars() {
  const styles = useStyles();
  const { runsElsewhere, runHere } = useRunsElsewhere();

  if (runsElsewhere.length === 0) {
    return null;
  }

  return (
    <ScrollView style={styles.bars} keyboardShouldPersistTaps="handled">
      {runsElsewhere.map(run => (
        <RunElsewhereBar key={run.runId} run={run} onRunHere={runId => void runHere(runId)} />
      ))}
    </ScrollView>
  );
}

const useStyles = themedStyles(() => ({
  bars: { flexGrow: 0, flexShrink: 0, maxHeight: BAR_HEIGHT * MOST_BARS_SHOWN },
}));
