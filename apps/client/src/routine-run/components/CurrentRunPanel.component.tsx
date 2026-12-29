import type { CurrentRunPanelProps } from '../routine-run.domain';
import { RunNoFitPanel } from './RunNoFitPanel.component';
import { RunStepPanel } from './RunStepPanel.component';
import { RunWaitPanel } from './RunWaitPanel.component';

export function CurrentRunPanel({ state, awaited, now, send }: CurrentRunPanelProps) {
  if (state.phase === 'notFitting') {
    return <RunNoFitPanel state={state} now={now} />;
  }

  return awaited === undefined ? (
    <RunStepPanel state={state} now={now} send={send} />
  ) : (
    <RunWaitPanel
      key={awaited.id}
      step={awaited}
      now={now}
      onExtend={addedSeconds => send({ type: 'backgroundExtended', id: awaited.id, addedSeconds })}
    />
  );
}
