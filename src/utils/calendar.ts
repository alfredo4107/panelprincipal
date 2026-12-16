import type { CodigoCalendario, FilaCalendarioEmpleado } from '../types';

export const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;

export interface DiaColumnaCalendario {
  dia: number;
  fecha: string;
  diaSemana: string;
  esFinDeSemana: boolean;
}

export function getDaysInMonth(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

export function getCalendarMonthDays(anio: number, mes: number): DiaColumnaCalendario[] {
  const totalDias = getDaysInMonth(anio, mes);
  const mm = String(mes).padStart(2, '0');
  const resultado: DiaColumnaCalendario[] = [];

  for (let dia = 1; dia <= totalDias; dia += 1) {
    const dd = String(dia).padStart(2, '0');
    const date = new Date(Date.UTC(anio, mes - 1, dia));
    const dow = date.getUTCDay();
    resultado.push({
      dia,
      fecha: `${anio}-${mm}-${dd}`,
      diaSemana: DIAS_SEMANA_CORTOS[dow],
      esFinDeSemana: dow === 0 || dow === 6,
    });
  }

  return resultado;
}

export function formatCodigoCalendarioLabel(codigo: CodigoCalendario): string {
  switch (codigo) {
    case 'A':
      return 'Asistencia';
    case 'R':
      return 'Retardo';
    case 'F':
      return 'Falta';
    case 'D':
      return 'Descanso';
    case 'S':
      return 'Sin registro';
  }
}

function escapeCsvField(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCalendarioCsv(
  dias: DiaColumnaCalendario[],
  filas: FilaCalendarioEmpleado[],
): string {
  const headers = [
    'Número',
    'Empleado',
    'Sucursal',
    'Servicio',
    ...dias.map((d) => `${String(d.dia).padStart(2, '0')} (${d.diaSemana})`),
  ];

  const lines: string[] = [headers.map(escapeCsvField).join(',')];

  for (const fila of filas) {
    const rowValues: Array<string | number> = [
      fila.numero_empleado,
      fila.nombre,
      fila.sitio_nombre ?? 'Sin sucursal',
      fila.servicio_nombre ?? 'Sin servicio',
      ...dias.map((d) => fila.dias[d.fecha]?.codigo ?? 'S'),
    ];
    lines.push(rowValues.map(escapeCsvField).join(','));
  }

  return `\uFEFF${lines.join('\n')}`;
}
