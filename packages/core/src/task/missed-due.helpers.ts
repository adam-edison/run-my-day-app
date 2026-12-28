import type {
  MissedChoice,
  MissedDue,
  MissedDueInput,
  MissedOption,
  MissedSetting,
} from './missed-due.domain';
import type { Repeat } from './repeat.domain';

const options: Record<MissedChoice, MissedOption> = {
  keepAll: {
    value: 'keepAll',
    label: 'Keep them all',
    explanation: 'Every missed one stays due',
  },
  keepOne: { value: 'keepOne', label: 'Keep just one', explanation: 'One stays due' },
  skip: { value: 'skip', label: 'Skip it', explanation: 'It moves to its next date' },
  keepOverdue: {
    value: 'keepOverdue',
    label: 'Keep it overdue',
    explanation: 'It stays overdue until you do it',
  },
  moveToNextDay: {
    value: 'moveToNextDay',
    label: 'Move it to the next day',
    explanation: 'It is due again each day until you do it',
  },
};

export function toMissedSetting(input: MissedDueInput): MissedSetting {
  const choice = toMissedChoice(input);

  if (input.kind === 'dueDates') {
    const choices = [options.keepAll, options.keepOne, options.skip];
    return { label: 'If you miss one', chosen: options[choice], choices };
  }

  if (input.kind === 'specificDates') {
    const choices = [options.keepAll, options.skip];
    return { label: 'If you miss one', chosen: options[choice], choices };
  }

  const choices = [options.keepOverdue, options.moveToNextDay];
  return { label: 'If you miss it', chosen: options[choice], choices };
}

export function toMissedDue(choice: MissedChoice, current: MissedDue): MissedDue {
  if (choice === 'keepAll' || choice === 'keepOverdue') {
    return { isOptional: false, ifMissed: 'oweAll' };
  }

  if (choice === 'keepOne') {
    return { isOptional: false, ifMissed: 'stayOverdue' };
  }

  return { ...current, isOptional: true };
}

export function toMissedText(isOptional: boolean, repeat: Repeat | null): string {
  const ifMissed = repeat?.type === 'dueDates' ? repeat.ifMissed : 'oweAll';
  const choice = toMissedChoice({ kind: repeat?.type ?? 'oneTime', isOptional, ifMissed });
  return choice === 'keepAll' || choice === 'keepOverdue' ? '' : options[choice].label;
}

function toMissedChoice({ kind, isOptional, ifMissed }: MissedDueInput): MissedChoice {
  if (kind === 'oneTime' || kind === 'completionDate') {
    return isOptional ? 'moveToNextDay' : 'keepOverdue';
  }

  if (isOptional) {
    return 'skip';
  }

  return kind === 'dueDates' && ifMissed === 'stayOverdue' ? 'keepOne' : 'keepAll';
}
