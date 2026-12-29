/** UTC is the deterministic display default; no browser timezone inference or date mutation. */
export function careerDateFormat(value: string | null | undefined, locale = 'en', timeZone = 'UTC', unavailable = 'Unavailable'): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return unavailable;
  const calendar = value.slice(0, 10);
  const day = new Date(calendar + 'T00:00:00Z');
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== calendar) return unavailable;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return unavailable;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric', month: 'short', day: 'numeric', timeZone: dateOnly ? 'UTC' : timeZone,
      ...(!dateOnly ? { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' } as const : {})
    }).format(date) + (!dateOnly && timeZone !== 'UTC' ? ' (' + timeZone + ')' : '');
  } catch { return unavailable; }
}
export function careerDateRange(start: string | undefined, end: string | undefined, locale = 'en', unavailable = 'Unavailable'): string {
  return start && end ? careerDateFormat(start, locale, 'UTC', unavailable) + ' — ' + careerDateFormat(end, locale, 'UTC', unavailable) : unavailable;
}
