export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function validateRequiredName(value: string, emptyMessage: string): ValidationResult<string> {
  const name = normalizeName(value);
  return name ? { ok: true, value: name } : { ok: false, error: emptyMessage };
}

export function parseRegisterNumber(value: string): ValidationResult<number> {
  const trimmed = value.trim();
  if (!/^\d{1,4}$/.test(trimmed) || Number(trimmed) < 1) {
    return { ok: false, error: "Numer w dzienniku musi być liczbą całkowitą od 1." };
  }
  return { ok: true, value: Number(trimmed) };
}

export function validateYearDates(
  startDate: string,
  endDate: string,
): ValidationResult<{ start: string; end: string }> {
  if (!isRealDate(startDate) || !isRealDate(endDate)) {
    return { ok: false, error: "Podaj poprawne daty rozpoczęcia i zakończenia roku szkolnego." };
  }
  if (endDate < startDate) {
    return { ok: false, error: "Data zakończenia nie może być wcześniejsza niż data rozpoczęcia." };
  }
  return { ok: true, value: { start: startDate, end: endDate } };
}

export function validatePin(value: string): ValidationResult<string> {
  return /^\d{4}$/.test(value) ? { ok: true, value } : { ok: false, error: "PIN musi składać się z czterech cyfr." };
}

export function defaultSchoolYear(today: Date): { label: string; startDate: string; endDate: string } {
  const startYear = today.getMonth() >= 7 ? today.getFullYear() : today.getFullYear() - 1;
  return {
    label: `Rok szkolny ${startYear}/${startYear + 1}`,
    startDate: `${startYear}-09-01`,
    endDate: `${startYear + 1}-06-30`,
  };
}
