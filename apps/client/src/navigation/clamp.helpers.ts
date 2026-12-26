export function clamp(value: number, lowest: number, highest: number): number {
  'worklet';
  const raised = Math.max(value, lowest);
  return Math.min(raised, highest);
}
