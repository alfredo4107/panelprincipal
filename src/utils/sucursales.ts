import type { AsignacionHistorial, Empleado, Servicio, Sitio } from '../types';

export const SERVICIO_NOMBRE_MAX_LENGTH = 60;

export function validateServicioNombre(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) {
    return 'Ingresa el nombre del servicio.';
  }
  if (clean.length > SERVICIO_NOMBRE_MAX_LENGTH) {
    return `El nombre del servicio no puede superar ${SERVICIO_NOMBRE_MAX_LENGTH} caracteres.`;
  }
  return null;
}

export function getServiciosForSucursal(
  sucursales: Sitio[],
  sucursalId: number | 'todas' | null | undefined,
): Servicio[] {
  if (sucursalId === 'todas' || sucursalId == null) {
    return sucursales.flatMap((s) => s.servicios ?? []);
  }
  const found = sucursales.find((s) => s.id === sucursalId);
  return found?.servicios ?? [];
}

export function findSucursalForEmpleado(
  emp: Pick<Empleado, 'sitio_ids'>,
  sucursales: Sitio[],
): Sitio | null {
  if (!emp.sitio_ids || emp.sitio_ids.length === 0) return null;
  return sucursales.find((s) => s.id === emp.sitio_ids[0]) ?? null;
}

export function findServicioForEmpleado(
  emp: Pick<Empleado, 'sitio_ids' | 'servicio_id'>,
  sucursales: Sitio[],
): Servicio | null {
  if (!emp.servicio_id) return null;
  for (const s of sucursales) {
    const match = (s.servicios ?? []).find((srv) => srv.id === emp.servicio_id);
    if (match) return match;
  }
  return null;
}

export function formatSucursalServicio(
  sucursalNombre?: string | null,
  servicioNombre?: string | null,
): string {
  const suc = sucursalNombre?.trim() || '';
  const srv = servicioNombre?.trim() || '';
  if (suc && srv) return `${suc} · ${srv}`;
  if (suc) return suc;
  if (srv) return srv;
  return 'Sin asignar';
}

export function filterEmpleadosBySucursalServicio(
  empleados: Empleado[],
  sucursalId: number | 'todas',
  servicioId: number | 'todos',
): Empleado[] {
  return empleados.filter((emp) => {
    if (sucursalId !== 'todas') {
      if (!emp.sitio_ids.includes(sucursalId)) return false;
    }
    if (servicioId !== 'todos') {
      if ((emp.servicio_id ?? null) !== servicioId) return false;
    }
    return true;
  });
}

export function parseSucursalDetailId(pathname: string): number | null {
  const match = pathname.match(/^\/admin\/(?:sucursales|sitios)\/(\d+)\/?$/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function countEmpleadosEnServicio(
  empleados: Empleado[],
  servicioId: number,
): number {
  return empleados.filter((e) => e.servicio_id === servicioId).length;
}

export function countEmpleadosEnSucursal(
  empleados: Empleado[],
  sucursalId: number,
): number {
  return empleados.filter((e) => e.sitio_ids.includes(sucursalId)).length;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(raw: string): boolean {
  if (!ISO_DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function subtractOneDayIso(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function sortHistorialCronologico(
  historial: AsignacionHistorial[],
): AsignacionHistorial[] {
  return [...historial].sort((a, b) => {
    if (a.fecha_inicio !== b.fecha_inicio) {
      return a.fecha_inicio.localeCompare(b.fecha_inicio);
    }
    // Si inician el mismo día, la asignación cerrada va antes de la actual
    if (a.fecha_fin === null && b.fecha_fin !== null) return 1;
    if (a.fecha_fin !== null && b.fecha_fin === null) return -1;
    return a.id - b.id;
  });
}

export function getUltimaAsignacion(
  historial: AsignacionHistorial[],
): AsignacionHistorial | null {
  if (!historial.length) return null;
  const sorted = sortHistorialCronologico(historial);
  return sorted[sorted.length - 1] ?? null;
}

export function validateNuevaAsignacionFecha(
  fechaInicio: string,
  historial: AsignacionHistorial[],
): string | null {
  const clean = fechaInicio.trim();
  if (!clean || !isValidIsoDate(clean)) {
    return 'Selecciona una fecha de inicio válida.';
  }
  const ultima = getUltimaAsignacion(historial);
  if (ultima && clean < ultima.fecha_inicio) {
    return `La fecha de inicio no puede ser anterior a la última asignación registrada (${ultima.fecha_inicio}).`;
  }
  return null;
}

export function applyCambioAsignacion(
  historial: AsignacionHistorial[],
  nueva: Omit<AsignacionHistorial, 'fecha_fin'>,
): AsignacionHistorial[] {
  const sorted = sortHistorialCronologico(historial);
  const diaAnterior = subtractOneDayIso(nueva.fecha_inicio);

  const cerradas = sorted.map((item, index) => {
    const isLastOpen = index === sorted.length - 1 && item.fecha_fin === null;
    if (!isLastOpen) return { ...item };
    const fechaFin = diaAnterior < item.fecha_inicio ? item.fecha_inicio : diaAnterior;
    return {
      ...item,
      fecha_fin: fechaFin,
    };
  });

  return sortHistorialCronologico([
    ...cerradas,
    {
      ...nueva,
      fecha_fin: null,
    },
  ]);
}

export function findAsignacionParaFecha(
  historial: AsignacionHistorial[] | undefined,
  fechaIso: string,
): AsignacionHistorial | null {
  if (!historial || historial.length === 0) return null;
  const sorted = sortHistorialCronologico(historial);
  if (!isValidIsoDate(fechaIso)) {
    return sorted[sorted.length - 1] ?? null;
  }
  // Buscar la asignación cuyo rango [fecha_inicio, fecha_fin] cubra fechaIso
  for (let i = sorted.length - 1; i >= 0; i--) {
    const item = sorted[i];
    if (fechaIso >= item.fecha_inicio && (item.fecha_fin === null || fechaIso <= item.fecha_fin)) {
      return item;
    }
  }
  return sorted[sorted.length - 1] ?? null;
}
