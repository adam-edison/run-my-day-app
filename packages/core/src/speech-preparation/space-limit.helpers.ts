import {
  BYTES_PER_MEGABYTE,
  defaultSpaceLimit,
  LOWEST_SPACE_LIMIT,
  MEGABYTES_PER_GIGABYTE,
  type SizeAmount,
  SPACE_LIMIT_STEP,
} from './space-limit.domain';

const amountPattern = /^\d+([.,]\d+)?$/;

export function toSavedSpaceLimit(savedText: string | null): number {
  const megabytes = Number(savedText);
  return isSpaceLimit(megabytes) ? megabytes : defaultSpaceLimit;
}

export function toHighestSpaceLimit(allowedBytes: number): number {
  const steps = Math.floor(allowedBytes / BYTES_PER_MEGABYTE / SPACE_LIMIT_STEP);
  return Math.max(LOWEST_SPACE_LIMIT, steps * SPACE_LIMIT_STEP);
}

export function toSizeAmount(megabytes: number): SizeAmount {
  if (megabytes < MEGABYTES_PER_GIGABYTE) {
    return { text: String(megabytes), unit: 'MB' };
  }

  const tenths = Math.round((megabytes / MEGABYTES_PER_GIGABYTE) * 10);
  return { text: String(tenths / 10), unit: 'GB' };
}

export function isSpaceLimit(megabytes: number, highest = Number.POSITIVE_INFINITY): boolean {
  const isInRange = megabytes >= LOWEST_SPACE_LIMIT && megabytes <= highest;
  return isInRange && megabytes % SPACE_LIMIT_STEP === 0;
}

export function toLowerSpaceLimit(typed: SizeAmount, highest: number): number {
  const megabytes = toMegabytes(typed) || 0;
  const steps = Math.ceil(megabytes / SPACE_LIMIT_STEP) - 1;
  return toLimitInRange(steps * SPACE_LIMIT_STEP, highest);
}

export function toHigherSpaceLimit(typed: SizeAmount, highest: number): number {
  const megabytes = toMegabytes(typed) || 0;
  const steps = Math.floor(megabytes / SPACE_LIMIT_STEP) + 1;
  return toLimitInRange(steps * SPACE_LIMIT_STEP, highest);
}

export function toMegabytes({ text, unit }: SizeAmount): number {
  const typed = text.trim();

  if (!amountPattern.test(typed)) {
    return Number.NaN;
  }

  const withPoint = typed.replace(',', '.');
  const amount = Number(withPoint);
  return unit === 'MB' ? amount : Math.round(amount * MEGABYTES_PER_GIGABYTE);
}

function toLimitInRange(megabytes: number, highest: number): number {
  const atLeast = Math.max(LOWEST_SPACE_LIMIT, megabytes);
  return Math.min(highest, atLeast);
}
