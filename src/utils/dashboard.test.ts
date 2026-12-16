import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRecentMovements,
  computeDashboardMetrics,
  computeSiteSummaries,
  getSiteInitials,
  getWeeklyAttendanceSeries,
} from './dashboard';
import type {
  Empleado,
  RegistroAsistenciaHoy,
  RegistroSospechoso,
  Sitio,
} from '../types';

const sampleSitios: Sitio[] = [
  { id: 1, nombre: 'Oficinas Corporativas CDMX', latitud: 19.43, longitud: -99.13, radio_metros: 100 },
  { id: 2, nombre: 'Planta Norte Monterrey', latitud: 25.68, longitud: -100.31, radio_metros: 150 },
];

const sampleEmpleados: Empleado[] = [
  { id: 1, numero_empleado: 'EMP-1001', nombre: 'Sofía Hernández', correo: 'sofia@empresa.mx', telefono: '5511111111', activo: true, sitio_ids: [1] },
  { id: 2, numero_empleado: 'EMP-1002', nombre: 'Carlos Mendoza', correo: 'carlos@empresa.mx', telefono: '5522222222', activo: true, sitio_ids: [1] },
  { id: 3, numero_empleado: 'EMP-1003', nombre: 'Diego Castillo', correo: 'diego@empresa.mx', telefono: '8133333333', activo: true, sitio_ids: [2] },
  { id: 4, numero_empleado: 'EMP-1004', nombre: 'Jorge Navarro', correo: 'jorge@empresa.mx', telefono: '5544444444', activo: true, sitio_ids: [2] },
];

const sampleRegistros: RegistroAsistenciaHoy[] = [
  { empleado_id: 1, numero_empleado: 'EMP-1001', nombre: 'Sofía Hernández', sitio_nombre: 'Oficinas Corporativas CDMX', estado: 'en_jornada', hora_entrada: '08:01', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 2, numero_empleado: 'EMP-1002', nombre: 'Carlos Mendoza', sitio_nombre: 'Oficinas Corporativas CDMX', estado: 'en_comida', hora_entrada: '08:04', hora_inicio_comida: '13:32', hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 3, numero_empleado: 'EMP-1003', nombre: 'Diego Castillo', sitio_nombre: 'Planta Norte Monterrey', estado: 'retardo', hora_entrada: '08:23', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 23 },
  { empleado_id: 4, numero_empleado: 'EMP-1004', nombre: 'Jorge Navarro', sitio_nombre: 'Planta Norte Monterrey', estado: 'sin_registro', hora_entrada: null, hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
];

const sampleSospechosos: RegistroSospechoso[] = [
  { id: 1, empleado_id: 3, numero_empleado: 'EMP-1003', nombre: 'Diego Castillo', fecha_hora: '2026-12-14 08:23', tipo: 'entrada', sitio_nombre: 'Planta Norte Monterrey', motivo: 'Velocidad anómala', precision_metros: 20, ubicacion_simulada: false, distancia_metros: 300, latitud: 25.68, longitud: -100.31, categoria: 'sospechoso', velocidad_kmh: 120 },
  { id: 2, empleado_id: 4, numero_empleado: 'EMP-1004', nombre: 'Jorge Navarro', fecha_hora: '2026-12-14 08:09', tipo: 'entrada', sitio_nombre: 'Oficinas Corporativas CDMX', motivo: 'Fuera de radio', precision_metros: 25, ubicacion_simulada: false, distancia_metros: 500, latitud: 19.43, longitud: -99.13, categoria: 'rechazado', velocidad_kmh: null },
];

test('computeDashboardMetrics calculates KPI totals, attendance percentage, and 3 ring indicators accurately', () => {
  const m = computeDashboardMetrics(sampleRegistros, sampleSospechosos);
  assert.equal(m.totalEmpleados, 4);
  assert.equal(m.presentesHoy, 3);
  assert.equal(m.retardos, 1);
  assert.equal(m.faltas, 1);
  assert.equal(m.sospechosos, 1);
  assert.equal(m.porcentajeAsistencia, 75);
  assert.deepEqual(m.indicadores, {
    presentes: 2,
    enComida: 1,
    sinRegistro: 1,
  });
});

test('buildRecentMovements sorts descending by time and classifies late entries and meals', () => {
  const moves = buildRecentMovements(sampleRegistros, 5);
  assert.equal(moves.length, 3);
  assert.equal(moves[0].nombre, 'Carlos Mendoza');
  assert.equal(moves[0].hora, '13:32');
  assert.equal(moves[0].categoria, 'comida');
  assert.equal(moves[1].nombre, 'Diego Castillo');
  assert.equal(moves[1].categoria, 'retardo');
  assert.equal(moves[2].nombre, 'Sofía Hernández');
  assert.equal(moves[2].categoria, 'entrada');
});

test('getSiteInitials and computeSiteSummaries derive initials and Operando vs Con retardos states', () => {
  assert.equal(getSiteInitials('Oficinas Corporativas CDMX'), 'OC');
  assert.equal(getSiteInitials('Planta Norte Monterrey'), 'PN');
  assert.equal(getSiteInitials('Centro Logístico Guadalajara'), 'CL');

  const summaries = computeSiteSummaries(sampleSitios, sampleEmpleados, sampleRegistros);
  assert.equal(summaries.length, 2);
  assert.equal(summaries[0].estado, 'operando');
  assert.equal(summaries[0].estadoLabel, 'Operando');
  assert.equal(summaries[0].empleadosCount, 2);
  assert.equal(summaries[1].estado, 'con_retardos');
  assert.equal(summaries[1].estadoLabel, 'Con retardos');
  assert.equal(summaries[1].retardosCount, 1);
});

test('getWeeklyAttendanceSeries returns valid series for all three period selectors', () => {
  assert.equal(getWeeklyAttendanceSeries('esta_semana').length, 6);
  assert.equal(getWeeklyAttendanceSeries('semana_pasada').length, 6);
  assert.equal(getWeeklyAttendanceSeries('este_mes').length, 4);
});
