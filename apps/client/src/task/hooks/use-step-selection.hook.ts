import { toSelectedStepDrafts, type StepDraft } from '@run-my-day/core/task-editor';
import { useState } from 'react';

export function useStepSelection(steps: StepDraft[]) {
  const [selectedKeys, setSelectedKeys] = useState<string[] | null>(null);
  const [copiedSteps, setCopiedSteps] = useState<StepDraft[]>([]);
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
      setCopiedSteps(selectedSteps);
      setSelectedKeys(null);
    },
  };
}
