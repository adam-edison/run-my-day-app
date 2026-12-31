import { describe, expect, it } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toRoutine,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('the announcement settings in the routine editor', () => {
  it('saves only the changed end of the routine, and undoes and redoes it', async () => {
    const routine = toRoutine('Morning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'announcementsChanged', announcements: { announcesEnd: false } });

    expect(toRoutineEditorState(actor.getSnapshot())).toMatchObject({ announcesEnd: false });
    expect(routineApi.saveRoutine).toHaveBeenLastCalledWith(
      { id: routine.id, announcesEnd: false },
      expect.any(AbortSignal)
    );

    actor.send({ type: 'undoRequested' });
    expect(toRoutineEditorState(actor.getSnapshot())).toMatchObject({ announcesEnd: true });

    actor.send({ type: 'redoRequested' });
    expect(toRoutineEditorState(actor.getSnapshot())).toMatchObject({ announcesEnd: false });
  });

  it('keeps the start of an archived routine on', async () => {
    const routine = { ...toRoutine('Morning routine', []), isArchived: true, announcesStart: true };
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'announcementsChanged', announcements: { announcesStart: false } });

    expect(toRoutineEditorState(actor.getSnapshot()).announcesStart).toBe(true);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });
});
