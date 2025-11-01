const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function diffInDays(target: Date, reference: Date) {
  return Math.ceil((target.getTime() - reference.getTime()) / MS_PER_DAY);
}

export function formatDateKey(date: Date) {
  return date.toISOString().split("T")[0];
}

export function toIsoForKey(date: Date) {
  return date.toISOString().replace(/[:.]/g, "-");
}
