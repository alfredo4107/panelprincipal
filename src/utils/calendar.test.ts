import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarioCsv,
  formatCodigoCalendarioLabel,
  getCalendarMonthDays,
  getDaysInMonth,
} from './calendar';
import type { FilaCalendarioEmpleado } from '../types';

test('getDaysInMonth and getCalendarMonthDays handle 28, 29, 30, and 31 day months accurately', () => {
  assert.equal(getDaysInMonth(2026, 2), 28);
  assert.equal(getDaysInMonth(2024, 2), 29);
  assert.equal(getDaysInMonth(2026, 11), 30);
  assert.equal(getDaysInMonth(2026, 12), 31);

  const feb2024 = getCalendarMonthDays(2024, 2);
  assert.equal(feb2024.length, 29);
  assert.equal(feb2024[28].fecha, '2024-02-29');
  assert.equal(feb2024[28].diaSemana, 'Jue');

  const dec2026 = getCalendarMonthDays(2026, 12);
  assert.equal(dec2026.length, 31);
  assert.equal(dec2026[0].fecha, '2026-12-01');
  assert.equal(dec2026[0].diaSemana, 'Mar');
  assert.equal(dec2026[5].esFinDeSemana, true);
});

test('formatCodigoCalendarioLabel returns Spanish labels for all 5 calendar codes', () => {
  assert.equal(formatCodigoCalendarioLabel('A'), 'Asistencia');
  assert.equal(formatCodigoCalendarioLabel('R'), 'Retardo');
  assert.equal(formatCodigoCalendarioLabel('F'), 'Falta');
  assert.equal(formatCodigoCalendarioLabel('D'), 'Descanso');
  assert.equal(formatCodigoCalendarioLabel('S'), 'Sin registro');
});

test('buildCalendarioCsv exports UTF-8 BOM, headers, and visible employee rows', () => {
  const dias = getCalendarMonthDays(2026, 12).slice(0, 3);
  const filas: FilaCalendarioEmpleado[] = [
    {
      empleado_id: 1,
      numero_empleado: 'EMP-1001',
      nombre: 'Sofía Hernández, Jr.',
      sitio_id: 1,
      sitio_nombre: 'Oficina central',
      servicio_id: 101,
      servicio_nombre: 'Administración',
      dias: {
        '2026-12-01': {
          fecha: '2026-12-01',
          codigo: 'A',
          sitio_nombre: 'Oficina central',
          servicio_nombre: 'Administración',
          hora_entrada: '08:01',
          hora_salida: '17:02',
          horas_trabajadas: 8,
          estado_dia: 'Asistencia',
          foto_url: null,
        },
        '2026-12-02': {
          fecha: '2026-12-02',
          codigo: 'R',
          sitio_nombre: 'Oficina central',
          servicio_nombre: 'Administración',
          hora_entrada: '08:22',
          hora_salida: '17:00',
          horas_trabajadas: 7.6,
          estado_dia: 'Retardo (22 min)',
          foto_url: null,
        },
      },
    },
  ];

  const csv = buildCalendarioCsv(dias, filas);
  assert.ok(csv.startsWith('\uFEFF'));
  const lines = csv.slice(1).split('\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[0], 'Número,Empleado,Sucursal,Servicio,01 (Mar),02 (Mié),03 (Jue)');
  assert.equal(
    lines[1],
    'EMP-1001,"Sofía Hernández, Jr.",Oficina central,Administración,A,R,S',
  );
});
