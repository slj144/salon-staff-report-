function formatLocalIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function weekEndingForDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(`${value}T12:00:00`) : new Date(value);
  const daysUntilSaturday = (6 - date.getDay() + 7) % 7;
  date.setDate(date.getDate() + daysUntilSaturday);
  return formatLocalIso(date);
}

export function shiftWeek(weekEnding: string, numberOfWeeks: number): string {
  const date = new Date(`${weekEnding}T12:00:00`);
  date.setDate(date.getDate() + numberOfWeeks * 7);
  return formatLocalIso(date);
}

export function formatWeekRange(weekStart: string, weekEnding: string): string {
  const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${formatter.format(new Date(`${weekStart}T00:00:00Z`))} — ${formatter.format(new Date(`${weekEnding}T00:00:00Z`))}`;
}

