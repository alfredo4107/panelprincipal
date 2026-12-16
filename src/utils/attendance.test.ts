import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAjusteMotivo,
  canAuthorizeAjuste,
  computeSemanasReporte,
  deriveDiaEstado,
  extractFechaFromTimestamp,
  filterAlertas,
  formatDiaEstadoLabel,
  formatEstadoAjuste,
  formatTipoAjuste,
  formatTipoRegistro,
  formatVelocidadKmh,
  getMondayIsoDate,
  getUltimoMovimiento,
  normalizeDiasReporte,
  summarizeAsistenciaDia,
  validateEmpleadoInput,
  validateSitioInput,
} from './attendance';
import type { DiaResumen, RegistroAsistenciaHoy, RegistroSospechoso } from '../types';

test('Spanish labels and adjustment authorization rules match domain expectations', () => {
  assert.equal(formatTipoRegistro('inicio_comida'), 'Inicio de comida');
  assert.equal(formatTipoAjuste('fin_comida'), 'Fin de comida');
  assert.equal(buildAjusteMotivo('olvido', ''), 'Olvido');
  assert.equal(
    buildAjusteMotivo('falla_tecnica', 'Sin señal en sótano'),
    'Falla técnica: Sin señal en sótano',
  );
  assert.equal(buildAjusteMotivo('otro', 'Permiso médico'), 'Otro: Permiso médico');
  assert.equal(formatEstadoAjuste('aceptado_empleado'), 'Aceptado (por autorizar)');

  assert.equal(canAuthorizeAjuste('aceptado_empleado'), true);
  assert.equal(canAuthorizeAjuste('pendiente_empleado'), false);
  assert.equal(canAuthorizeAjuste('autorizado'), false);
  assert.equal(canAuthorizeAjuste('rechazado_empleado'), false);
});

test('validateEmpleadoInput and validateSitioInput reject invalid payloads with Spanish messages', () => {
  assert.match(
    validateEmpleadoInput({
      numero_empleado: '',
      nombre: 'Ana López',
      correo: 'ana@empresa.mx',
      telefono: '5512345678',
    }) || '',
    /número de empleado/i,
  );
  assert.equal(
    validateEmpleadoInput({
      numero_empleado: 'EMP-1020',
      nombre: 'Ana López',
      correo: 'ana@empresa.mx',
      telefono: '5512345678',
    }),
    null,
  );

  assert.match(
    validateSitioInput({
      nombre: 'Bodega Sur',
      latitud: 120,
      longitud: -99,
      radio_metros: 20,
    }) || '',
    /latitud/i,
  );
  assert.match(
    validateSitioInput({
      nombre: 'Bodega Sur',
      latitud: 19.3,
      longitud: -190,
      radio_metros: 20,
    }) || '',
    /longitud/i,
  );
  assert.match(
    validateSitioInput({
      nombre: 'Bodega Sur',
      latitud: 19.3,
      longitud: -99.1,
      radio_metros: 4,
    }) || '',
    /5 y 200/i,
  );
  assert.match(
    validateSitioInput({
      nombre: 'Bodega Sur',
      latitud: 19.3,
      longitud: -99.1,
      radio_metros: 201,
    }) || '',
    /5 y 200/i,
  );
  assert.equal(
    validateSitioInput({
      nombre: 'Bodega Sur',
      latitud: 19.3,
      longitud: -99.1,
      radio_metros: 20,
    }),
    null,
  );
  assert.equal(
    validateSitioInput({
      nombre: 'Bodega Sur',
      latitud: 19.3,
      longitud: -99.1,
      radio_metros: 200,
    }),
    null,
  );
});

test('deriveDiaEstado, getUltimoMovimiento, and summarizeAsistenciaDia cover all 4 dashboard states', () => {
  const rows: RegistroAsistenciaHoy[] = [
    {
      empleado_id: 1,
      numero_empleado: 'EMP-1001',
      nombre: 'Sofía Hernández',
      sitio_nombre: 'CDMX',
      estado: 'en_jornada',
      hora_entrada: '08:01',
      hora_inicio_comida: null,
      hora_fin_comida: null,
      hora_salida: null,
      minutos_retardo: 0,
    },
    {
      empleado_id: 2,
      numero_empleado: 'EMP-1002',
      nombre: 'Carlos Mendoza',
      sitio_nombre: 'CDMX',
      estado: 'en_comida',
      hora_entrada: '08:04',
      hora_inicio_comida: '13:32',
      hora_fin_comida: null,
      hora_salida: null,
      minutos_retardo: 0,
    },
    {
      empleado_id: 3,
      numero_empleado: 'EMP-1003',
      nombre: 'Valeria Morales',
      sitio_nombre: 'MTY',
      estado: 'retardo',
      hora_entrada: '08:18',
      hora_inicio_comida: '13:00',
      hora_fin_comida: '13:45',
      hora_salida: null,
      minutos_retardo: 18,
    },
    {
      empleado_id: 4,
      numero_empleado: 'EMP-1004',
      nombre: 'Mariana Juárez',
      sitio_nombre: 'CDMX',
      estado: 'jornada_completa',
      hora_entrada: '07:58',
      hora_inicio_comida: '13:05',
      hora_fin_comida: '13:50',
      hora_salida: '17:04',
      minutos_retardo: 0,
    },
    {
      empleado_id: 5,
      numero_empleado: 'EMP-1005',
      nombre: 'Jorge Navarro',
      sitio_nombre: 'CDMX',
      estado: 'sin_registro',
      hora_entrada: null,
      hora_inicio_comida: null,
      hora_fin_comida: null,
      hora_salida: null,
      minutos_retardo: 0,
    },
  ];

  assert.equal(formatDiaEstadoLabel(deriveDiaEstado(rows[0])), 'Presente');
  assert.equal(formatDiaEstadoLabel(deriveDiaEstado(rows[1])), 'En comida');
  assert.equal(formatDiaEstadoLabel(deriveDiaEstado(rows[2])), 'Presente');
  assert.equal(formatDiaEstadoLabel(deriveDiaEstado(rows[3])), 'Salió');
  assert.equal(formatDiaEstadoLabel(deriveDiaEstado(rows[4])), 'Sin registro');

  assert.equal(getUltimoMovimiento(rows[0]), 'Entrada · 08:01');
  assert.equal(getUltimoMovimiento(rows[1]), 'Inicio de comida · 13:32');
  assert.equal(getUltimoMovimiento(rows[2]), 'Fin de comida · 13:45');
  assert.equal(getUltimoMovimiento(rows[3]), 'Salida · 17:04');
  assert.equal(getUltimoMovimiento(rows[4]), '—');

  assert.deepEqual(summarizeAsistenciaDia(rows), {
    presentes: 2,
    ausentes: 1,
    enComida: 1,
    salidas: 1,
  });
});

test('filterAlertas, extractFechaFromTimestamp, and formatVelocidadKmh handle tabs and dates accurately', () => {
  assert.equal(extractFechaFromTimestamp('2026-12-14 08:11'), '2026-12-14');
  assert.equal(extractFechaFromTimestamp('2026-12-13T17:45:00Z'), '2026-12-13');
  assert.equal(formatVelocidadKmh(138.4), '138 km/h');
  assert.equal(formatVelocidadKmh(null), '—');
  assert.equal(formatVelocidadKmh(undefined), '—');

  const sampleAlerts: RegistroSospechoso[] = [
    {
      id: 1,
      empleado_id: 6,
      numero_empleado: 'EMP-1006',
      nombre: 'Luis Ortiz',
      fecha_hora: '2026-12-14 08:11',
      tipo: 'entrada',
      sitio_nombre: 'Monterrey',
      motivo: 'Velocidad anómala',
      precision_metros: 20,
      ubicacion_simulada: false,
      distancia_metros: 400,
      latitud: 25.6,
      longitud: -100.3,
      categoria: 'sospechoso',
      velocidad_kmh: 138,
    },
    {
      id: 2,
      empleado_id: 4,
      numero_empleado: 'EMP-1004',
      nombre: 'Diego Castillo',
      fecha_hora: '2026-12-13 08:23',
      tipo: 'entrada',
      sitio_nombre: 'Guadalajara',
      motivo: 'Ubicación simulada',
      precision_metros: 5,
      ubicacion_simulada: true,
      distancia_metros: 15,
      latitud: 20.6,
      longitud: -103.3,
      categoria: 'rechazado',
      velocidad_kmh: null,
    },
  ];

  assert.equal(filterAlertas(sampleAlerts, 'sospechoso', '').length, 1);
  assert.equal(filterAlertas(sampleAlerts, 'rechazado', '').length, 1);
  assert.equal(filterAlertas(sampleAlerts, 'sospechoso', '2026-12-14').length, 1);
  assert.equal(filterAlertas(sampleAlerts, 'sospechoso', '2026-12-13').length, 0);
  assert.equal(filterAlertas(sampleAlerts, 'rechazado', '2026-12-13').length, 1);
});

test('normalizeDiasReporte and computeSemanasReporte detect 90% overtime week, excess overtime week, and incomplete shifts', () => {
  assert.equal(getMondayIsoDate('2026-12-10'), '2026-12-07');
  assert.equal(getMondayIsoDate('2026-12-13'), '2026-12-07');

  const dias: DiaResumen[] = [
    // Semana 1 (inicio 2026-11-30): 8.1h extra => 90% del límite semanal de 9h extra (alerta ámbar)
    { fecha: '2026-12-01', entrada: '08:00', salida: '16:00', horas_trabajadas: 8, estado: 'Completa', nota: null },
    { fecha: '2026-12-02', entrada: '08:00', salida: '18:00', horas_trabajadas: 10, estado: 'Completa', nota: null },
    { fecha: '2026-12-03', entrada: '08:00', salida: '18:06', horas_trabajadas: 10.1, estado: 'Completa', nota: null },
    { fecha: '2026-12-04', entrada: '08:00', salida: '18:00', horas_trabajadas: 10, estado: 'Completa', nota: null },
    { fecha: '2026-12-05', entrada: '08:00', salida: '18:00', horas_trabajadas: 10, estado: 'Completa', nota: null },
    // Semana 2 (inicio 2026-12-07): 5 días con 10.5h + 1 jornada incompleta => 9 dobles, 3.5 triples (alerta roja)
    { fecha: '2026-12-07', entrada: '08:00', salida: '18:30', horas_trabajadas: 10.5, estado: 'Completa', nota: null },
    { fecha: '2026-12-08', entrada: '08:00', salida: '18:30', horas_trabajadas: 10.5, estado: 'Completa', nota: null },
    { fecha: '2026-12-09', entrada: '08:00', salida: '18:30', horas_trabajadas: 10.5, estado: 'Completa', nota: null },
    { fecha: '2026-12-10', entrada: '08:00', salida: '18:30', horas_trabajadas: 10.5, estado: 'Completa', nota: null },
    { fecha: '2026-12-11', entrada: '08:00', salida: '18:30', horas_trabajadas: 10.5, estado: 'Completa', nota: null },
    { fecha: '2026-12-12', entrada: '08:00', salida: null, horas_trabajadas: 4.5, estado: 'Jornada incompleta', nota: null },
  ];

  const norm = normalizeDiasReporte(dias);
  assert.equal(norm[0].horas_ordinarias, 8);
  assert.equal(norm[0].horas_extra, 0);
  assert.equal(norm[1].horas_extra, 2);
  assert.equal(norm[10].jornada_incompleta, true);

  const semanas = computeSemanasReporte(dias);
  assert.equal(semanas.length, 2);
  assert.equal(semanas[0].inicio_semana, '2026-11-30');
  assert.equal(semanas[0].extra_dobles, 8.1);
  assert.equal(semanas[0].porcentaje_limite, 90);
  assert.equal(semanas[0].alerta?.nivel, 'ambar');
  assert.match(semanas[0].alerta?.mensaje || '', /90%/);

  assert.equal(semanas[1].inicio_semana, '2026-12-07');
  assert.equal(semanas[1].horas_ordinarias, 44.5);
  assert.equal(semanas[1].extra_dobles, 9);
  assert.equal(semanas[1].extra_triples, 3.5);
  assert.equal(semanas[1].excedentes, 3.5);
  assert.equal(semanas[1].alerta?.nivel, 'rojo');
});

test('validateSitioFields returns per-field errors and accepts valid coordinates and radius', async () => {
  const { validateSitioFields } = await import('./attendance');

  const emptyRes = validateSitioFields({
    nombre: '   ',
    latitud: '',
    longitud: '',
    radio_metros: '',
  });
  assert.ok(emptyRes.errors.nombre);
  assert.ok(emptyRes.errors.latitud);
  assert.ok(emptyRes.errors.longitud);
  assert.ok(emptyRes.errors.radio_metros);
  assert.equal(emptyRes.parsed, undefined);

  const rangeRes = validateSitioFields({
    nombre: 'A'.repeat(61),
    latitud: '95',
    longitud: '-185',
    radio_metros: '250',
  });
  assert.match(rangeRes.errors.nombre || '', /60/);
  assert.match(rangeRes.errors.latitud || '', /-90 y 90/);
  assert.match(rangeRes.errors.longitud || '', /-180 y 180/);
  assert.match(rangeRes.errors.radio_metros || '', /5 y 200/);

  const validRes = validateSitioFields({
    nombre: 'Sucursal Querétaro',
    latitud: '20.5888',
    longitud: '-100.3899',
    radio_metros: '20',
  });
  assert.deepEqual(validRes.errors, {});
  assert.deepEqual(validRes.parsed, {
    nombre: 'Sucursal Querétaro',
    latitud: 20.5888,
    longitud: -100.3899,
    radio_metros: 20,
  });
});

test('formatEstadoContrasenaLabel and filterEmpleados handle all 4 password statuses', async () => {
  const { filterEmpleados, formatEstadoContrasenaLabel } = await import('./attendance');

  assert.equal(formatEstadoContrasenaLabel('pendiente'), 'Pendiente');
  assert.equal(formatEstadoContrasenaLabel('creada'), 'Creada');
  assert.equal(formatEstadoContrasenaLabel('enlace_vencido'), 'Enlace vencido');
  assert.equal(formatEstadoContrasenaLabel('sin_enlace'), 'Sin enlace');
  assert.equal(formatEstadoContrasenaLabel(undefined), 'Sin enlace');

  const sample = [
    { id: 1, numero_empleado: 'EMP-1', nombre: 'Sofía', correo: 's@e.mx', telefono: '1', activo: true, sitio_ids: [1], estado_contrasena: 'creada' as const },
    { id: 2, numero_empleado: 'EMP-2', nombre: 'Valeria', correo: 'v@e.mx', telefono: '2', activo: true, sitio_ids: [1], estado_contrasena: 'pendiente' as const },
    { id: 3, numero_empleado: 'EMP-3', nombre: 'Jorge', correo: 'j@e.mx', telefono: '3', activo: true, sitio_ids: [1], estado_contrasena: 'enlace_vencido' as const },
    { id: 4, numero_empleado: 'EMP-4', nombre: 'Daniela', correo: 'd@e.mx', telefono: '4', activo: false, sitio_ids: [1], estado_contrasena: 'sin_enlace' as const },
  ];

  assert.equal(filterEmpleados(sample, '', 'todos').length, 4);
  assert.equal(filterEmpleados(sample, '', 'pendiente')[0].id, 2);
  assert.equal(filterEmpleados(sample, '', 'creada')[0].id, 1);
  assert.equal(filterEmpleados(sample, '', 'enlace_vencido')[0].id, 3);
  assert.equal(filterEmpleados(sample, '', 'sin_enlace')[0].id, 4);
  assert.equal(filterEmpleados(sample, 'jorge', 'enlace_vencido').length, 1);
  assert.equal(filterEmpleados(sample, 'jorge', 'creada').length, 0);
});
