export const APP_NAME = 'Atalayas';

export const APP_DESCRIPTION =
  'Atalayas — Panel administrativo de control de asistencia laboral, empleados, sucursales, calendario, alertas, correcciones y reportes.';

export const DEFAULT_PANEL_URL = 'https://panel.atalayas.com.mx';
export const DEFAULT_FICHAJE_URL = 'https://fichaje.atalayas.com.mx';
export const DEFAULT_API_URL = 'https://api.atalayas.com.mx';
export const DEFAULT_MAIL_FROM = 'noreply@atalayas.com.mx';

export function resolveEnvString(
  value: unknown,
  fallback: string,
): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  return fallback;
}

const env =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env as Record<string, unknown>)
    : {};

export const PANEL_URL = resolveEnvString(env.VITE_PANEL_URL, DEFAULT_PANEL_URL);
export const FICHAJE_URL = resolveEnvString(env.VITE_FICHAJE_URL, DEFAULT_FICHAJE_URL);
export const MAIL_FROM = resolveEnvString(env.VITE_MAIL_FROM, DEFAULT_MAIL_FROM);
