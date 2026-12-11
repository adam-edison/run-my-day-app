import type { RoutineRejection } from '@run-my-day/core/routine';
import type { RoutineScreenState } from '@run-my-day/core/routine-screen';

import { AddForm } from '../../form/components/AddForm.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useRoutineScreen } from '../hooks/use-routine-screen.hook';
import type { RoutineListView } from '../routine.domain';
import { ADD_ROUTINE_TEXTS } from '../routine.messages';
import { RoutineList } from './RoutineList.component';

const saveErrors: Record<RoutineRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this routine.',
  forbidden: 'You do not have permission to add routines.',
};

export function RoutinesScreen() {
  const { state, changeName, submitRoutine, refreshRoutines } = useRoutineScreen();

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Routines
      </ThemedText>
      <AddForm
        texts={ADD_ROUTINE_TEXTS}
        value={state.name}
        fieldError={state.nameError}
        saveError={state.saveRejection === null ? null : saveErrors[state.saveRejection]}
        canAdd={state.phase === 'ready'}
        isSaving={state.phase === 'saving'}
        saveUnconfirmed={state.phase === 'saveUnconfirmed'}
        onChangeValue={changeName}
        onSubmit={submitRoutine}
        onRefresh={refreshRoutines}
      />
      <RoutineList
        view={toRoutineListView(state)}
        routines={state.routines}
        onRetry={refreshRoutines}
      />
    </Card>
  );
}

function toRoutineListView({ phase, routines }: RoutineScreenState): RoutineListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  return routines.length === 0 ? 'empty' : 'routines';
}
