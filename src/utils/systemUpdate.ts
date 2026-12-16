import type {
  EstadoActualizacionSistema,
  ResultadoValidacionActualizacion,
  VersionActualizacionSistema,
} from '../types';

export const MAX_UPDATE_ZIP_BYTES = 20 * 1024 * 1024; // 20 MB

export const SCOPE_UPDATE_MESSAGE =
  'Esta actualización solo reemplaza archivos del panel y de la app de fichaje. No cambia nada del servidor ni de la base de datos.';

export function validateUpdateZipFile(
  file: { name: string; size: number } | null,
): string | null {
  if (!file) {
    return 'Selecciona un archivo .zip';
  }
  const normalizedName = file.name.trim().toLowerCase();
  if (!normalizedName.endsWith('.zip')) {
    return 'Selecciona un archivo .zip';
  }
  if (file.size <= 0) {
    return 'El archivo está vacío. Selecciona un archivo .zip válido.';
  }
  if (file.size > MAX_UPDATE_ZIP_BYTES) {
    return 'El archivo supera 20 MB';
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export function canApplySystemUpdate(params: {
  resultado: ResultadoValidacionActualizacion | null;
  aceptoRespaldo: boolean;
  aplicando: boolean;
  restaurando: boolean;
}): boolean {
  const { resultado, aceptoRespaldo, aplicando, restaurando } = params;
  return Boolean(
    resultado &&
      resultado.valido === true &&
      aceptoRespaldo === true &&
      !aplicando &&
      !restaurando,
  );
}

export function formatEstadoActualizacionLabel(
  estado: EstadoActualizacionSistema,
): string {
  return estado === 'restaurada' ? 'Restaurada' : 'Aplicada';
}

export function incrementSemverMinor(version: string): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) return '1.1.0';
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return `${major}.${minor + 1}.0`;
}

export function extractVersionFromFilename(
  filename: string,
  currentVersion: string,
): string {
  const match = /(\d+\.\d+\.\d+)/.exec(filename);
  if (match && match[1] !== currentVersion) {
    return match[1];
  }
  return incrementSemverMinor(currentVersion);
}

export function getVersionActualFromHistorial(
  historial: VersionActualizacionSistema[],
): VersionActualizacionSistema | null {
  if (historial.length === 0) return null;
  return historial.find((item) => item.es_actual) ?? historial[0];
}
