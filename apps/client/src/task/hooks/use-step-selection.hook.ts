import { toSelectedStepDrafts, type StepDraft } from '@run-my-day/core/task-editor';
import { useState } from 'react';

export function useStepSelection(steps: StepDraft[]) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [copiedSteps, setCopiedSteps] = useState<StepDraft[]>([]);
  const selectedSteps = toSelectedStepDrafts(steps, selectedKeys);

  return {
    selectedKeys,
    selectedSteps,
    copiedSteps,
    toggleSelected(key: string): void {
      const isSelected = selectedKeys.includes(key);
      const toggled = isSelected
        ? selectedKeys.filter(selected => selected !== key)
        : [...selectedKeys, key];
      setSelectedKeys(toggled);
    },
    copySelected(): void {
      setCopiedSteps(selectedSteps);
      setSelectedKeys([]);
    },
    clearSelected(): void {
      setSelectedKeys([]);
    },
  };
}
