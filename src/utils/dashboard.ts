import type {
  Empleado,
  RegistroAsistenciaHoy,
  RegistroSospechoso,
  Sitio,
} from '../types';
import { deriveDiaEstado } from './attendance';

export type PeriodoGrafica = 'esta_semana' | 'semana_pasada' | 'este_mes';

export interface DashboardMetrics {
  presentesHoy: number;
  retardos: number;
  faltas: number;
  sospechosos: number;
  totalEmpleados: number;
  porcentajeAsistencia: number;
  indicadores: {
    presentes: number;
    enComida: number;
    sinRegistro: number;
  };
}

export type MovimientoCategoria = 'entrada' | 'comida' | 'salida' | 'retardo';

export interface MovimientoReciente {
  empleado_id: number;
  numero_empleado: string;
  nombre: string;
  tipoLabel: string;
  hora: string;
  categoria: MovimientoCategoria;
  sitio_nombre: string | null;
}

export interface PuntoGraficaSemanal {
  etiqueta: string;
  presentes: number;
  retardos: number;
  faltas: number;
}

export interface ResumenSitioDashboard {
  id: number;
  iniciales: string;
  nombre: string;
  empleadosCount: number;
  presentesCount: number;
  retardosCount: number;
  estado: 'operando' | 'con_retardos';
  estadoLabel: 'Operando' | 'Con retardos';
}

export function computeDashboardMetrics(
  registros: RegistroAsistenciaHoy[],
  sospechososList: RegistroSospechoso[],
): DashboardMetrics {
  const totalEmpleados = registros.length;
  let presentesHoy = 0;
  let retardos = 0;
  let faltas = 0;
  let indPresentes = 0;
  let indEnComida = 0;
  let indSinRegistro = 0;

  for (const row of registros) {
    const estadoDia = deriveDiaEstado(row);
    if (estadoDia === 'sin_registro') {
      faltas += 1;
      indSinRegistro += 1;
    } else {
      presentesHoy += 1;
      if (estadoDia === 'en_comida') {
        indEnComida += 1;
      } else {
        indPresentes += 1;
      }
    }

    if (row.estado === 'retardo' || row.minutos_retardo > 0) {
      retardos += 1;
    }
  }

  const sospechosos = sospechososList.filter(
    (s) => (s.categoria ?? 'sospechoso') === 'sospechoso',
  ).length;

  const porcentajeAsistencia =
    totalEmpleados > 0 ? Math.round((presentesHoy / totalEmpleados) * 100) : 0;

  return {
    presentesHoy,
    retardos,
    faltas,
    sospechosos,
    totalEmpleados,
    porcentajeAsistencia,
    indicadores: {
      presentes: indPresentes,
      enComida: indEnComida,
      sinRegistro: indSinRegistro,
    },
  };
}

export function buildRecentMovements(
  registros: RegistroAsistenciaHoy[],
  limit = 6,
): MovimientoReciente[] {
  const items: MovimientoReciente[] = [];

  for (const row of registros) {
    if (row.hora_salida) {
      items.push({
        empleado_id: row.empleado_id,
        numero_empleado: row.numero_empleado,
        nombre: row.nombre,
        tipoLabel: 'Salida',
        hora: row.hora_salida,
        categoria: 'salida',
        sitio_nombre: row.sitio_nombre,
      });
    } else if (row.hora_fin_comida) {
      items.push({
        empleado_id: row.empleado_id,
        numero_empleado: row.numero_empleado,
        nombre: row.nombre,
        tipoLabel: 'Fin de comida',
        hora: row.hora_fin_comida,
        categoria: 'entrada',
        sitio_nombre: row.sitio_nombre,
      });
    } else if (row.hora_inicio_comida) {
      items.push({
        empleado_id: row.empleado_id,
        numero_empleado: row.numero_empleado,
        nombre: row.nombre,
        tipoLabel: 'En comida',
        hora: row.hora_inicio_comida,
        categoria: 'comida',
        sitio_nombre: row.sitio_nombre,
      });
    } else if (row.hora_entrada) {
      const esRetardo = row.estado === 'retardo' || row.minutos_retardo > 0;
      items.push({
        empleado_id: row.empleado_id,
        numero_empleado: row.numero_empleado,
        nombre: row.nombre,
        tipoLabel: esRetardo ? `Entrada (retardo ${row.minutos_retardo} min)` : 'Entrada',
        hora: row.hora_entrada,
        categoria: esRetardo ? 'retardo' : 'entrada',
        sitio_nombre: row.sitio_nombre,
      });
    }
  }

  return items
    .sort((a, b) => b.hora.localeCompare(a.hora))
    .slice(0, limit);
}

export function getWeeklyAttendanceSeries(
  periodo: PeriodoGrafica,
): PuntoGraficaSemanal[] {
  switch (periodo) {
    case 'esta_semana':
      return [
        { etiqueta: 'Lun', presentes: 13, retardos: 1, faltas: 1 },
        { etiqueta: 'Mar', presentes: 12, retardos: 2, faltas: 1 },
        { etiqueta: 'Mié', presentes: 14, retardos: 1, faltas: 0 },
        { etiqueta: 'Jue', presentes: 11, retardos: 3, faltas: 1 },
        { etiqueta: 'Vie', presentes: 12, retardos: 2, faltas: 1 },
        { etiqueta: 'Sáb', presentes: 11, retardos: 1, faltas: 3 },
      ];
    case 'semana_pasada':
      return [
        { etiqueta: 'Lun', presentes: 14, retardos: 1, faltas: 0 },
        { etiqueta: 'Mar', presentes: 13, retardos: 1, faltas: 1 },
        { etiqueta: 'Mié', presentes: 13, retardos: 2, faltas: 0 },
        { etiqueta: 'Jue', presentes: 12, retardos: 2, faltas: 1 },
        { etiqueta: 'Vie', presentes: 13, retardos: 1, faltas: 1 },
        { etiqueta: 'Sáb', presentes: 10, retardos: 2, faltas: 3 },
      ];
    case 'este_mes':
      return [
        { etiqueta: 'Sem 1', presentes: 13, retardos: 2, faltas: 1 },
        { etiqueta: 'Sem 2', presentes: 14, retardos: 1, faltas: 1 },
        { etiqueta: 'Sem 3', presentes: 12, retardos: 2, faltas: 2 },
        { etiqueta: 'Sem 4', presentes: 13, retardos: 2, faltas: 1 },
      ];
  }
}

export function getSiteInitials(nombre: string): string {
  const words = nombre
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['de', 'del', 'la', 'el', 'los', 'las'].includes(w.toLowerCase()));
  if (words.length === 0) return 'ST';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function computeSiteSummaries(
  sitios: Sitio[],
  empleados: Empleado[],
  registros: RegistroAsistenciaHoy[],
): ResumenSitioDashboard[] {
  return sitios.map((sitio) => {
    const empleadosDelSitio = empleados.filter((e) => e.sitio_ids.includes(sitio.id));
    const registrosDelSitio = registros.filter((r) => r.sitio_nombre === sitio.nombre);

    const presentesCount = registrosDelSitio.filter(
      (r) => deriveDiaEstado(r) !== 'sin_registro',
    ).length;
    const retardosCount = registrosDelSitio.filter(
      (r) => r.estado === 'retardo' || r.minutos_retardo > 0,
    ).length;

    const conRetardos = retardosCount > 0;

    return {
      id: sitio.id,
      iniciales: getSiteInitials(sitio.nombre),
      nombre: sitio.nombre,
      empleadosCount: empleadosDelSitio.length,
      presentesCount,
      retardosCount,
      estado: conRetardos ? 'con_retardos' : 'operando',
      estadoLabel: conRetardos ? 'Con retardos' : 'Operando',
    };
  });
}
