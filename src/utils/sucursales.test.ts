import test from 'node:test';
import assert from 'node:assert/strict';
import type { AsignacionHistorial, Empleado, Sitio } from '../types';
import {
  applyCambioAsignacion,
  countEmpleadosEnServicio,
  countEmpleadosEnSucursal,
  filterEmpleadosBySucursalServicio,
  findAsignacionParaFecha,
  formatSucursalServicio,
  getServiciosForSucursal,
  parseSucursalDetailId,
  sortHistorialCronologico,
  subtractOneDayIso,
  validateNuevaAsignacionFecha,
  validateServicioNombre,
} from './sucursales';

const sampleSucursales: Sitio[] = [
  {
    id: 1,
    nombre: 'Oficina central',
    direccion: 'Av. Reforma 296',
    latitud: 19.43,
    longitud: -99.13,
    radio_metros: 20,
    activo: true,
    servicios: [
      { id: 101, sitio_id: 1, nombre: 'Administración', activo: true },
      { id: 102, sitio_id: 1, nombre: 'Ventas', activo: true },
      { id: 103, sitio_id: 1, nombre: 'Mantenimiento', activo: true },
    ],
  },
  {
    id: 2,
    nombre: 'Obra norte',
    direccion: 'Av. Universidad 1420',
    latitud: 25.68,
    longitud: -100.31,
    radio_metros: 50,
    activo: true,
    servicios: [
      { id: 201, sitio_id: 2, nombre: 'Campo', activo: true },
      { id: 202, sitio_id: 2, nombre: 'Supervisión', activo: true },
    ],
  },
];

const sampleEmpleados: Empleado[] = [
  {
    id: 1,
    numero_empleado: 'EMP-1001',
    nombre: 'Sofía Hernández',
    correo: 'sofia@empresa.mx',
    telefono: '5511112222',
    activo: true,
    sitio_ids: [1],
    servicio_id: 101,
  },
  {
    id: 2,
    numero_empleado: 'EMP-1002',
    nombre: 'Carlos Mendoza',
    correo: 'carlos@empresa.mx',
    telefono: '5511112223',
    activo: true,
    sitio_ids: [1],
    servicio_id: 102,
  },
  {
    id: 3,
    numero_empleado: 'EMP-1003',
    nombre: 'Valeria Morales',
    correo: 'valeria@empresa.mx',
    telefono: '8182302203',
    activo: true,
    sitio_ids: [2],
    servicio_id: 201,
  },
];

test('validateServicioNombre enforces required and 60-char max limit', () => {
  assert.match(validateServicioNombre('   ') || '', /nombre del servicio/i);
  assert.match(validateServicioNombre('A'.repeat(61)) || '', /60/);
  assert.equal(validateServicioNombre('A'.repeat(60)), null);
  assert.equal(validateServicioNombre('Administración'), null);
});

test('getServiciosForSucursal cascades services by selected branch', () => {
  assert.equal(getServiciosForSucursal(sampleSucursales, 'todas').length, 5);
  assert.deepEqual(
    getServiciosForSucursal(sampleSucursales, 1).map((s) => s.nombre),
    ['Administración', 'Ventas', 'Mantenimiento'],
  );
  assert.deepEqual(
    getServiciosForSucursal(sampleSucursales, 2).map((s) => s.nombre),
    ['Campo', 'Supervisión'],
  );
  assert.equal(getServiciosForSucursal(sampleSucursales, 999).length, 0);
});

test('filterEmpleadosBySucursalServicio and counts work across branches and services', () => {
  assert.equal(filterEmpleadosBySucursalServicio(sampleEmpleados, 'todas', 'todos').length, 3);
  assert.equal(filterEmpleadosBySucursalServicio(sampleEmpleados, 1, 'todos').length, 2);
  assert.equal(filterEmpleadosBySucursalServicio(sampleEmpleados, 1, 102).length, 1);
  assert.equal(filterEmpleadosBySucursalServicio(sampleEmpleados, 1, 102)[0].id, 2);
  assert.equal(filterEmpleadosBySucursalServicio(sampleEmpleados, 2, 101).length, 0);

  assert.equal(countEmpleadosEnSucursal(sampleEmpleados, 1), 2);
  assert.equal(countEmpleadosEnSucursal(sampleEmpleados, 2), 1);
  assert.equal(countEmpleadosEnServicio(sampleEmpleados, 101), 1);
  assert.equal(countEmpleadosEnServicio(sampleEmpleados, 202), 0);
});

test('formatSucursalServicio and parseSucursalDetailId format labels and dynamic routes', () => {
  assert.equal(
    formatSucursalServicio('Oficina central', 'Administración'),
    'Oficina central · Administración',
  );
  assert.equal(formatSucursalServicio('Obra norte', null), 'Obra norte');
  assert.equal(formatSucursalServicio(null, null), 'Sin asignar');

  assert.equal(parseSucursalDetailId('/admin/sucursales/1'), 1);
  assert.equal(parseSucursalDetailId('/admin/sucursales/42/'), 42);
  assert.equal(parseSucursalDetailId('/admin/sitios/2'), 2);
  assert.equal(parseSucursalDetailId('/admin/sucursales'), null);
  assert.equal(parseSucursalDetailId('/admin/sucursales/abc'), null);
});

test('subtractOneDayIso handles month and year rollovers cleanly in UTC', () => {
  assert.equal(subtractOneDayIso('2026-12-15'), '2026-12-14');
  assert.equal(subtractOneDayIso('2026-03-01'), '2026-02-28');
  assert.equal(subtractOneDayIso('2024-03-01'), '2024-02-29');
  assert.equal(subtractOneDayIso('2026-01-01'), '2025-12-31');
});

test('validateNuevaAsignacionFecha rejects dates earlier than the last recorded assignment', () => {
  const historial: AsignacionHistorial[] = [
    {
      id: 1,
      sucursal_id: 1,
      sucursal_nombre: 'Oficina central',
      servicio_id: 102,
      servicio_nombre: 'Ventas',
      fecha_inicio: '2025-02-01',
      fecha_fin: '2026-05-31',
    },
    {
      id: 2,
      sucursal_id: 1,
      sucursal_nombre: 'Oficina central',
      servicio_id: 101,
      servicio_nombre: 'Administración',
      fecha_inicio: '2026-06-01',
      fecha_fin: null,
    },
  ];

  assert.match(validateNuevaAsignacionFecha('', historial) || '', /fecha de inicio válida/i);
  assert.match(
    validateNuevaAsignacionFecha('2026-05-31', historial) || '',
    /anterior a la última asignación.*2026-06-01/i,
  );
  assert.equal(validateNuevaAsignacionFecha('2026-06-01', historial), null);
  assert.equal(validateNuevaAsignacionFecha('2026-12-15', historial), null);
});

test('applyCambioAsignacion closes previous active assignment with day before and preserves chronological order', () => {
  const initial: AsignacionHistorial[] = [
    {
      id: 2,
      sucursal_id: 1,
      sucursal_nombre: 'Oficina central',
      servicio_id: 101,
      servicio_nombre: 'Administración',
      fecha_inicio: '2026-06-01',
      fecha_fin: null,
    },
    {
      id: 1,
      sucursal_id: 1,
      sucursal_nombre: 'Oficina central',
      servicio_id: 102,
      servicio_nombre: 'Ventas',
      fecha_inicio: '2025-02-01',
      fecha_fin: '2026-05-31',
    },
  ];

  const sorted = sortHistorialCronologico(initial);
  assert.equal(sorted[0].id, 1);
  assert.equal(sorted[1].id, 2);

  const updated = applyCambioAsignacion(initial, {
    id: 3,
    sucursal_id: 2,
    sucursal_nombre: 'Obra norte',
    servicio_id: 202,
    servicio_nombre: 'Supervisión',
    fecha_inicio: '2026-12-15',
  });

  assert.equal(updated.length, 3);
  assert.equal(updated[0].fecha_fin, '2026-05-31');
  assert.equal(updated[1].fecha_fin, '2026-12-14');
  assert.equal(updated[2].fecha_inicio, '2026-12-15');
  assert.equal(updated[2].fecha_fin, null);
  assert.equal(updated[2].sucursal_nombre, 'Obra norte');
  assert.equal(updated[2].servicio_nombre, 'Supervisión');

  // Historical lookup by date resolves original assignment on past date
  assert.equal(findAsignacionParaFecha(updated, '2025-10-10')?.servicio_nombre, 'Ventas');
  assert.equal(findAsignacionParaFecha(updated, '2026-12-11')?.servicio_nombre, 'Administración');
  assert.equal(findAsignacionParaFecha(updated, '2026-12-15')?.servicio_nombre, 'Supervisión');
});
