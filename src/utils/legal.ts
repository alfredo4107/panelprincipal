import type {
  AdminRol,
  DatosEmpresaLegal,
  SeccionDocumentoLegal,
} from '../types';

const MESES_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const DEFAULT_FECHA_VIGOR_ISO = '2027-01-01';

export const DEFAULT_DATOS_EMPRESA: DatosEmpresaLegal = {
  razon_social: 'Servicios Corporativos del Centro, S.A. de C.V.',
  domicilio: 'Av. Paseo de la Reforma 250, Col. Juárez, C.P. 06600, Ciudad de México',
  correo_privacidad: 'privacidad@empresa.mx',
  fecha_vigor: DEFAULT_FECHA_VIGOR_ISO,
};

/**
 * Convierte una fecha ISO (YYYY-MM-DD) a formato legible en español de México:
 * ej. "2027-01-01" -> "1 de enero de 2027".
 */
export function formatFechaLegal(fecha: string): string {
  const clean = fecha.trim();
  if (!clean) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) {
    return clean;
  }
  const anio = Number(match[1]);
  const mesIdx = Number(match[2]) - 1;
  const dia = Number(match[3]);
  if (
    !Number.isInteger(anio) ||
    mesIdx < 0 ||
    mesIdx > 11 ||
    !Number.isInteger(dia) ||
    dia < 1 ||
    dia > 31
  ) {
    return clean;
  }
  return `${dia} de ${MESES_ES[mesIdx]} de ${anio}`;
}

/**
 * Reemplaza automáticamente los marcadores [Razón social], [domicilio],
 * [correo de privacidad] y [fecha] en un texto legal.
 * Si un dato está vacío, conserva el marcador original para evitar huecos silenciosos.
 */
export function replaceLegalPlaceholders(
  texto: string,
  datos: DatosEmpresaLegal,
): string {
  const razonSocial = datos.razon_social.trim();
  const domicilio = datos.domicilio.trim();
  const correo = datos.correo_privacidad.trim();
  const fechaFormateada = formatFechaLegal(datos.fecha_vigor);

  return texto
    .replace(/\[Razón social\]/gi, () => razonSocial || '[Razón social]')
    .replace(/\[domicilio\]/gi, () => domicilio || '[domicilio]')
    .replace(/\[correo de privacidad\]/gi, () => correo || '[correo de privacidad]')
    .replace(/\[fecha\]/gi, () => fechaFormateada || '[fecha]');
}

/**
 * Genera una copia de las secciones con todos los marcadores reemplazados.
 */
export function renderDocumentoPreview(
  secciones: SeccionDocumentoLegal[],
  datos: DatosEmpresaLegal,
): SeccionDocumentoLegal[] {
  return secciones.map((seccion) => ({
    ...seccion,
    titulo: replaceLegalPlaceholders(seccion.titulo, datos),
    contenido: replaceLegalPlaceholders(seccion.contenido, datos),
  }));
}

/**
 * Calcula el siguiente número de versión menor (ej. "1.0" -> "1.1", "1.1" -> "1.2").
 */
export function incrementLegalVersion(versionActual: string): string {
  const match = /^(\d+)\.(\d+)$/.exec(versionActual.trim());
  if (!match) {
    return '1.1';
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return `${major}.${minor + 1}`;
}

/**
 * Solo el superadministrador puede ver y editar la sección "Textos legales".
 */
export function canAccessTextosLegales(rol: AdminRol | null | undefined): boolean {
  return rol === 'superadministrador';
}

export interface DatosEmpresaErrors {
  razon_social?: string;
  domicilio?: string;
  correo_privacidad?: string;
  fecha_vigor?: string;
}

export function validateDatosEmpresa(datos: DatosEmpresaLegal): DatosEmpresaErrors {
  const errors: DatosEmpresaErrors = {};
  if (!datos.razon_social.trim()) {
    errors.razon_social = 'Ingresa la razón social de la empresa.';
  }
  if (!datos.domicilio.trim()) {
    errors.domicilio = 'Ingresa el domicilio fiscal o comercial.';
  }
  const correo = datos.correo_privacidad.trim();
  if (!correo) {
    errors.correo_privacidad = 'Ingresa el correo de privacidad.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errors.correo_privacidad = 'Ingresa un correo de privacidad válido.';
  }
  if (!datos.fecha_vigor.trim()) {
    errors.fecha_vigor = 'Selecciona la fecha de entrada en vigor.';
  }
  return errors;
}

export function formatRolAdminLabel(rol: AdminRol): string {
  if (rol === 'superadministrador') return 'Superadministrador';
  if (rol === 'administrador_rh') return 'Recursos Humanos';
  return 'Supervisor';
}
