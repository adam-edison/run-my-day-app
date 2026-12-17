import type { RoutineScreenState } from '@run-my-day/core/routine-screen';

import { QuickAddBox } from '../../form/components/QuickAddBox.component';
import { Card } from '../../layout/components/Card.component';
import { useScreenCount } from '../../layout/hooks/use-screen-count.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useRoutineScreen } from '../hooks/use-routine-screen.hook';
import type { RoutineListView } from '../routine.domain';
import {
  ADD_ROUTINE_TEXTS,
  ROUTINES_REFRESH_UNCONFIRMED_MESSAGE,
  toRoutineSaveError,
} from '../routine.messages';
import { RoutineList } from './RoutineList.component';

export function RoutinesScreen() {
  const { state, changeName, clearName, submitRoutine, refreshRoutines } = useRoutineScreen();
  const view = toRoutineListView(state);
  const isLoaded = view !== 'loading' && view !== 'loadFailed';
  useScreenCount(isLoaded ? state.routines.length : null);

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Routines
      </ThemedText>
      <QuickAddBox
        texts={ADD_ROUTINE_TEXTS}
        value={state.name}
        fieldError={state.nameError}
        saveError={toRoutineSaveError(state.saveRejection)}
        canAdd={state.phase === 'ready' || state.phase === 'saving'}
        isSaving={state.phase === 'saving'}
        unconfirmedSave={
          state.phase === 'saveUnconfirmed'
            ? {
                message: ROUTINES_REFRESH_UNCONFIRMED_MESSAGE,
                actionTitle: 'Refresh routines',
                onAction: refreshRoutines,
              }
            : null
        }
        closeLabel="Clear"
        onChangeValue={changeName}
        onClose={clearName}
        onAdd={submitRoutine}
      />
      <RoutineList view={view} routines={state.routines} onRetry={refreshRoutines} />
    </Card>
  );
}

function toRoutineListView({ phase, routines }: RoutineScreenState): RoutineListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  return routines.length === 0 ? 'empty' : 'routines';
}
