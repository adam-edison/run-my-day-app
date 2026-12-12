import { toSelectedStepDrafts, type StepDraft } from '@run-my-day/core/task-editor';
import { useState, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useStepSelection(steps: StepDraft[]) {
  const { copiedSteps: copiedStepsStore } = useAppClients();
  const copiedSteps = useSyncExternalStore(copiedStepsStore.subscribe, copiedStepsStore.getSteps);
  const [selectedKeys, setSelectedKeys] = useState<string[] | null>(null);
  const isSelecting = selectedKeys !== null;
  const selectedSteps = toSelectedStepDrafts(steps, selectedKeys ?? []);

  return {
    isSelecting,
    selectedKeys: selectedKeys ?? [],
    selectedSteps,
    copiedSteps,
    startSelecting(): void {
      setSelectedKeys([]);
    },
    stopSelecting(): void {
      setSelectedKeys(null);
    },
    toggleSelected(key: string): void {
      const current = selectedKeys ?? [];
      const toggled = current.includes(key)
        ? current.filter(selected => selected !== key)
        : [...current, key];
      setSelectedKeys(toggled);
    },
    copySelected(): void {
      copiedStepsStore.copy(selectedSteps);
    },
    selectAll(): void {
      const allKeys = steps.map(step => step.key);
      setSelectedKeys(allKeys);
    },
    selectNone(): void {
      setSelectedKeys([]);
    },
  };
}
