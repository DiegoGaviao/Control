/**
 * Timezone utilities for consistent date handling
 * Uses America/Sao_Paulo (BRT) as the application timezone
 */

const APP_TIMEZONE = 'America/Sao_Paulo';

/**
 * Converts a local datetime-local input string to ISO string in UTC
 * Interprets the input as America/Sao_Paulo timezone (BRT/BRST)
 * @param localDateTimeString - Format: "YYYY-MM-DDTHH:mm"
 * @returns ISO string in UTC
 */
export function localToUTC(localDateTimeString: string): string {
  // Add seconds and Brazil timezone offset (-03:00)
  // This ensures the datetime is interpreted as Brazil time
  const isoWithOffset = `${localDateTimeString}:00-03:00`;
  
  // Convert to UTC ISO string
  return new Date(isoWithOffset).toISOString();
}

/**
 * Converts a UTC ISO string to local datetime-local format
 * Converts to America/Sao_Paulo timezone (BRT/BRST)
 * @param utcString - ISO string in UTC
 * @returns Format: "YYYY-MM-DDTHH:mm"
 */
export function utcToLocal(utcString: string): string {
  const date = new Date(utcString);
  
  // Convert to Brazil timezone
  const localString = date.toLocaleString('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  
  // Format: "YYYY-MM-DD, HH:mm" -> "YYYY-MM-DDTHH:mm"
  const [datePart, timePart] = localString.split(', ');
  return `${datePart}T${timePart}`;
}

/**
 * Formats a UTC date to display in the app timezone
 * @param utcString - ISO string in UTC
 * @param format - Intl.DateTimeFormat options
 * @returns Formatted string
 */
export function formatInTimezone(
  utcString: string,
  format: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }
): string {
  const date = new Date(utcString);
  return new Intl.DateTimeFormat('pt-BR', {
    ...format,
    timeZone: APP_TIMEZONE,
  }).format(date);
}

/**
 * Returns a stable YYYY-MM-DD key in the application timezone (America/Sao_Paulo)
 * Useful for grouping and equality checks independent of the user's local timezone
 */
export function dateKeyInAppTz(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  // Use en-CA to reliably get YYYY-MM-DD output
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Formats a dateKey (YYYY-MM-DD) into a human-readable string in app timezone
 * Ensures no day-shift by anchoring at 12:00 UTC before formatting
 */
export function formatDateKeyInAppTz(
  dateKey: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }
): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  // Anchor at noon UTC to avoid crossing day boundaries in target TZ
  const safeUtcDate = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0));
  return new Intl.DateTimeFormat('pt-BR', {
    ...options,
    timeZone: APP_TIMEZONE,
  }).format(safeUtcDate);
}
