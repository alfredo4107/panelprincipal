import type {
  CategoriaAlerta,
  DiaResumen,
  Empleado,
  EstadoAjuste,
  EstadoAsistenciaDia,
  EstadoContrasena,
  MotivoAjusteCategoria,
  RegistroAsistenciaHoy,
  RegistroSospechoso,
  SemanaResumen,
  TipoAjuste,
  TipoRegistro,
} from '../types';

export function formatTipoRegistro(tipo: TipoRegistro): string {
  switch (tipo) {
    case 'entrada':
      return 'Entrada';
    case 'inicio_comida':
      return 'Inicio de comida';
    case 'fin_comida':
      return 'Fin de comida';
    case 'salida':
      return 'Salida';
  }
}

export function formatEstadoAjuste(estado: EstadoAjuste): string {
  switch (estado) {
    case 'pendiente_empleado':
      return 'Pendiente del empleado';
    case 'aceptado_empleado':
      return 'Aceptado (por autorizar)';
    case 'rechazado_empleado':
      return 'Rechazado por empleado';
    case 'autorizado':
      return 'Autorizado';
  }
}

export function formatTipoAjuste(tipo: TipoAjuste): string {
  switch (tipo) {
    case 'entrada':
      return 'Entrada';
    case 'salida':
      return 'Salida';
    case 'inicio_comida':
      return 'Inicio de comida';
    case 'fin_comida':
      return 'Fin de comida';
    case 'comida':
      return 'Comida';
    case 'jornada_completa':
      return 'Jornada completa';
  }
}

export function buildAjusteMotivo(
  categoria: MotivoAjusteCategoria,
  textoOpcional?: string,
): string {
  const base =
    categoria === 'olvido'
      ? 'Olvido'
      : categoria === 'falla_tecnica'
        ? 'Falla técnica'
        : 'Otro';
  const extra = textoOpcional?.trim();
  return extra ? `${base}: ${extra}` : base;
}

export function canAuthorizeAjuste(estado: EstadoAjuste): boolean {
  return estado === 'aceptado_empleado';
}

export function validateEmpleadoInput(input: {
  numero_empleado: string;
  nombre: string;
  correo: string;
  telefono: string;
}): string | null {
  if (!input.numero_empleado.trim()) {
    return 'El número de empleado es obligatorio.';
  }
  if (!input.nombre.trim() || input.nombre.trim().length < 3) {
    return 'Ingresa el nombre completo del empleado (mínimo 3 caracteres).';
  }
  if (!input.correo.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.correo.trim())) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (!input.telefono.trim() || input.telefono.replace(/\D/g, '').length < 8) {
    return 'Ingresa un número de teléfono válido (mínimo 8 dígitos).';
  }
  return null;
}

export function validateSitioInput(input: {
  nombre: string;
  latitud: number;
  longitud: number;
  radio_metros: number;
}): string | null {
  if (!input.nombre.trim()) {
    return 'El nombre de la sucursal es obligatorio.';
  }
  if (!Number.isFinite(input.latitud) || input.latitud < -90 || input.latitud > 90) {
    return 'La latitud debe ser un número entre -90 y 90.';
  }
  if (!Number.isFinite(input.longitud) || input.longitud < -180 || input.longitud > 180) {
    return 'La longitud debe ser un número entre -180 y 180.';
  }
  if (!Number.isFinite(input.radio_metros) || input.radio_metros < 5 || input.radio_metros > 200) {
    return 'El radio permitido debe estar entre 5 y 200 metros.';
  }
  return null;
}

export interface SitioFieldErrors {
  nombre?: string;
  latitud?: string;
  longitud?: string;
  radio_metros?: string;
}

export function parseNumericField(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

export function validateSitioFields(input: {
  nombre: string;
  latitud: string;
  longitud: string;
  radio_metros: string;
}): {
  errors: SitioFieldErrors;
  parsed?: { nombre: string; latitud: number; longitud: number; radio_metros: number };
} {
  const errors: SitioFieldErrors = {};
  const nombreClean = input.nombre.trim();

  if (!nombreClean) {
    errors.nombre = 'Ingresa el nombre de la sucursal.';
  } else if (nombreClean.length > 60) {
    errors.nombre = 'El nombre de la sucursal no puede superar 60 caracteres.';
  }

  const lat = parseNumericField(input.latitud);
  if (!input.latitud.trim()) {
    errors.latitud = 'Ingresa la latitud de la sucursal.';
  } else if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    errors.latitud = 'La latitud debe estar entre -90 y 90.';
  }

  const lon = parseNumericField(input.longitud);
  if (!input.longitud.trim()) {
    errors.longitud = 'Ingresa la longitud de la sucursal.';
  } else if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    errors.longitud = 'La longitud debe estar entre -180 y 180.';
  }

  const radio = parseNumericField(input.radio_metros);
  if (!input.radio_metros.trim()) {
    errors.radio_metros = 'Ingresa el radio permitido en metros.';
  } else if (!Number.isFinite(radio) || radio < 5 || radio > 200) {
    errors.radio_metros = 'El radio permitido debe estar entre 5 y 200 metros.';
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    errors,
    parsed: {
      nombre: nombreClean,
      latitud: lat,
      longitud: lon,
      radio_metros: Math.round(radio),
    },
  };
}

export function deriveDiaEstado(
  row: Pick<
    RegistroAsistenciaHoy,
    'estado' | 'hora_entrada' | 'hora_inicio_comida' | 'hora_fin_comida' | 'hora_salida'
  >,
): EstadoAsistenciaDia {
  if (
    row.estado === 'en_comida' ||
    (Boolean(row.hora_inicio_comida) && !row.hora_fin_comida && !row.hora_salida)
  ) {
    return 'en_comida';
  }
  if (row.estado === 'jornada_completa' || Boolean(row.hora_salida)) {
    return 'salio';
  }
  if (row.estado === 'sin_registro' || !row.hora_entrada) {
    return 'sin_registro';
  }
  return 'presente';
}

export function formatDiaEstadoLabel(
  estado: EstadoAsistenciaDia,
): 'Presente' | 'En comida' | 'Salió' | 'Sin registro' {
  switch (estado) {
    case 'presente':
      return 'Presente';
    case 'en_comida':
      return 'En comida';
    case 'salio':
      return 'Salió';
    case 'sin_registro':
      return 'Sin registro';
  }
}

export function getUltimoMovimiento(
  row: Pick<
    RegistroAsistenciaHoy,
    'hora_entrada' | 'hora_inicio_comida' | 'hora_fin_comida' | 'hora_salida'
  >,
): string {
  if (row.hora_salida) {
    return `Salida · ${row.hora_salida}`;
  }
  if (row.hora_fin_comida) {
    return `Fin de comida · ${row.hora_fin_comida}`;
  }
  if (row.hora_inicio_comida) {
    return `Inicio de comida · ${row.hora_inicio_comida}`;
  }
  if (row.hora_entrada) {
    return `Entrada · ${row.hora_entrada}`;
  }
  return '—';
}

export function summarizeAsistenciaDia(rows: RegistroAsistenciaHoy[]): {
  presentes: number;
  ausentes: number;
  enComida: number;
  salidas: number;
} {
  let presentes = 0;
  let ausentes = 0;
  let enComida = 0;
  let salidas = 0;

  for (const row of rows) {
    const estado = deriveDiaEstado(row);
    if (estado === 'presente') {
      presentes += 1;
    } else if (estado === 'sin_registro') {
      ausentes += 1;
    } else if (estado === 'en_comida') {
      enComida += 1;
    } else if (estado === 'salio') {
      salidas += 1;
    }
  }

  return { presentes, ausentes, enComida, salidas };
}

export function extractFechaFromTimestamp(fechaHora: string): string {
  const match = fechaHora.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

export function formatVelocidadKmh(velocidadKmh?: number | null): string {
  if (typeof velocidadKmh !== 'number' || !Number.isFinite(velocidadKmh) || velocidadKmh < 0) {
    return '—';
  }
  return `${Math.round(velocidadKmh)} km/h`;
}

export function filterAlertas(
  registros: RegistroSospechoso[],
  categoria: CategoriaAlerta,
  fechaFiltro: string,
): RegistroSospechoso[] {
  const targetDate = fechaFiltro.trim();
  return registros.filter((item) => {
    const itemCat: CategoriaAlerta = item.categoria ?? 'sospechoso';
    if (itemCat !== categoria) return false;
    if (!targetDate) return true;
    return extractFechaFromTimestamp(item.fecha_hora) === targetDate;
  });
}

export interface DiaReporteFila {
  fecha: string;
  horas_trabajadas: number;
  horas_ordinarias: number;
  horas_extra: number;
  jornada_incompleta: boolean;
}

export function normalizeDiasReporte(dias: DiaResumen[]): DiaReporteFila[] {
  return dias.map((dia) => {
    const trabajadas = Number(dia.horas_trabajadas.toFixed(1));
    const incompleta =
      typeof dia.jornada_incompleta === 'boolean'
        ? dia.jornada_incompleta
        : Boolean(dia.entrada && !dia.salida) ||
          dia.estado.toLowerCase().includes('incompleta');
    const ordinarias =
      typeof dia.horas_ordinarias === 'number'
        ? Number(dia.horas_ordinarias.toFixed(1))
        : Number(Math.min(trabajadas, 8).toFixed(1));
    const extra =
      typeof dia.horas_extra === 'number'
        ? Number(dia.horas_extra.toFixed(1))
        : Number(Math.max(0, trabajadas - 8).toFixed(1));

    return {
      fecha: dia.fecha,
      horas_trabajadas: trabajadas,
      horas_ordinarias: ordinarias,
      horas_extra: extra,
      jornada_incompleta: incompleta,
    };
  });
}

export function getMondayIsoDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = date.getUTCDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  date.setUTCDate(date.getUTCDate() + diffToMonday);
  return date.toISOString().slice(0, 10);
}

export function computeSemanasReporte(
  dias: DiaResumen[],
  semanasBackend?: SemanaResumen[],
): SemanaResumen[] {
  if (semanasBackend && semanasBackend.length > 0) {
    return semanasBackend;
  }

  const normalized = normalizeDiasReporte(dias);
  const grouped = new Map<string, DiaReporteFila[]>();

  for (const fila of normalized) {
    const inicio = getMondayIsoDate(fila.fecha);
    const list = grouped.get(inicio) ?? [];
    list.push(fila);
    grouped.set(inicio, list);
  }

  const semanas: SemanaResumen[] = [];
  const sortedKeys = Array.from(grouped.keys()).sort();

  for (const inicio of sortedKeys) {
    const filas = grouped.get(inicio) || [];
    const totalOrd = Number(
      filas.reduce((sum, f) => sum + f.horas_ordinarias, 0).toFixed(1),
    );
    const totalExtra = Number(
      filas.reduce((sum, f) => sum + f.horas_extra, 0).toFixed(1),
    );
    const extraDobles = Number(Math.min(totalExtra, 9).toFixed(1));
    const extraTriples = Number(Math.max(0, totalExtra - 9).toFixed(1));
    const ordOverflow = Math.max(0, totalOrd - 48);
    const excedentes = Number((ordOverflow + extraTriples).toFixed(1));
    const hasIncompleta = filas.some((f) => f.jornada_incompleta);
    const porcentajeLimite = Math.round((extraDobles / 9) * 100);

    let alerta: SemanaResumen['alerta'] = null;
    if (extraTriples > 0 || excedentes > 0) {
      alerta = {
        nivel: 'rojo',
        mensaje: `Excede el límite semanal de 9 h extra (${extraTriples} h triples / excedentes).`,
      };
    } else if (extraDobles >= 8.1) {
      alerta = {
        nivel: 'ambar',
        mensaje: `Al ${porcentajeLimite}% del límite semanal de 9 h extra (${extraDobles} h dobles).`,
      };
    } else if (extraDobles >= 6 || hasIncompleta) {
      alerta = {
        nivel: 'ambar',
        mensaje: hasIncompleta
          ? 'Semana con jornada incompleta pendiente de revisión.'
          : 'Cerca del límite semanal de 9 h extra dobles.',
      };
    }

    semanas.push({
      inicio_semana: inicio,
      horas_ordinarias: totalOrd,
      extra_dobles: extraDobles,
      extra_triples: extraTriples,
      excedentes,
      porcentaje_limite: porcentajeLimite,
      alerta,
    });
  }

  return semanas;
}

export type FiltroEstadoContrasena = 'todos' | EstadoContrasena;

export function formatEstadoContrasenaLabel(
  estado?: EstadoContrasena | null,
): 'Pendiente' | 'Creada' | 'Enlace vencido' | 'Sin enlace' {
  switch (estado ?? 'sin_enlace') {
    case 'pendiente':
      return 'Pendiente';
    case 'creada':
      return 'Creada';
    case 'enlace_vencido':
      return 'Enlace vencido';
    case 'sin_enlace':
      return 'Sin enlace';
  }
}

export function filterEmpleados(
  empleados: Empleado[],
  busqueda: string,
  estadoContrasena: FiltroEstadoContrasena,
): Empleado[] {
  const q = busqueda.trim().toLowerCase();
  return empleados.filter((emp) => {
    const estadoActual: EstadoContrasena = emp.estado_contrasena ?? 'sin_enlace';
    if (estadoContrasena !== 'todos' && estadoActual !== estadoContrasena) {
      return false;
    }
    if (!q) return true;
    return (
      emp.nombre.toLowerCase().includes(q) ||
      emp.numero_empleado.toLowerCase().includes(q)
    );
  });
}
