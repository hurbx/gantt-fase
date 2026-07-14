const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];
const MS_PER_DAY = 86400000;

export function addWorkingDays(dateStr, days, workingDays = DEFAULT_WORKING_DAYS) {
  const date = new Date(dateStr + 'T00:00:00');
  let remaining = days;
  while (remaining > 0) {
    date.setDate(date.getDate() + 1);
    if (workingDays.includes(date.getDay() || 7)) {
      remaining--;
    }
  }
  return date.toISOString().slice(0, 10);
}

export function countWorkingDays(startStr, endStr, workingDays = DEFAULT_WORKING_DAYS) {
  const start = new Date(startStr + 'T00:00:00');
  const end = new Date(endStr + 'T00:00:00');
  if (end <= start) return 0;
  let count = 0;
  const current = new Date(start);
  current.setDate(current.getDate() + 1);
  while (current <= end) {
    if (workingDays.includes(current.getDay() || 7)) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

export function getEarliestStart(tasks) {
  if (!tasks.length) return new Date().toISOString().slice(0, 10);
  return tasks.reduce((min, t) => (t.start < min ? t.start : min), tasks[0].start);
}

export function getLatestEnd(tasks) {
  if (!tasks.length) return new Date().toISOString().slice(0, 10);
  return tasks.reduce((max, t) => (t.end > max ? t.end : max), tasks[0].end);
}

export function daysBetween(a, b) {
  return Math.round(Math.abs((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / MS_PER_DAY));
}

export function dateAddDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
