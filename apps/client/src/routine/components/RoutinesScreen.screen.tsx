import type { RoutineScreenState } from '@run-my-day/core/routine-screen';
import { View } from 'react-native';

import { PageLine } from '../../layout/components/PageLine.component';
import { PageLineTitle } from '../../layout/components/PageLineTitle.component';
import { PageList } from '../../navigation/components/PageList.component';
import { useAddedItemId } from '../../navigation/hooks/use-added-item-id.hook';
import { useStartedRun } from '../../routine-run/hooks/use-started-run.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import { useRoutineScreen } from '../hooks/use-routine-screen.hook';
import type { RoutineListView } from '../routine.domain';
import { toRoutineCountLabel } from '../routine.messages';
import { RoutineListMessage } from './RoutineListMessage.component';
import { RoutineListRow } from './RoutineListRow.component';

export function RoutinesScreen() {
  const styles = useStyles();
  const { state, refreshRoutines } = useRoutineScreen();
  const { toRunPhase, openRun } = useStartedRun();
  const addedId = useAddedItemId('routine');
  const { routines } = state;
  const view = toRoutineListView(state);

  if (view !== 'routines') {
    return <RoutineListMessage view={view} onRetry={refreshRoutines} />;
  }

  return (
    <>
      <PageLine>
        <View
          role="heading"
          aria-level={2}
          aria-label={toRoutineCountLabel(routines.length)}
          style={styles.heading}
        >
          <PageLineTitle name="All routines" count={routines.length} />
        </View>
      </PageLine>
      <PageList
        label="Routines"
        itemHeight={rowMinHeight}
        data={routines}
        revealedKey={addedId}
        keyExtractor={routine => routine.id}
        renderItem={(routine, index) => (
          <RoutineListRow
            routine={routine}
            runPhase={toRunPhase(routine.id)}
            isStriped={index % 2 === 1}
            isHighlighted={routine.id === addedId}
            onOpenRun={id => openRun({ type: 'routine', id })}
          />
        )}
      />
    </>
  );
}

function toRoutineListView({ phase, routines }: RoutineScreenState): RoutineListView {
  if (phase === 'loadFailed') {
    return phase;
  }

  if (routines.length > 0) {
    return 'routines';
  }

  return phase === 'loading' ? 'loading' : 'empty';
}

const useStyles = themedStyles(() => ({
  heading: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
}));
