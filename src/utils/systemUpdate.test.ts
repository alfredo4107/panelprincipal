import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_UPDATE_ZIP_BYTES,
  canApplySystemUpdate,
  extractVersionFromFilename,
  formatEstadoActualizacionLabel,
  formatFileSize,
  getVersionActualFromHistorial,
  validateUpdateZipFile,
} from './systemUpdate';
import type {
  ResultadoValidacionActualizacion,
  VersionActualizacionSistema,
} from '../types';

test('validateUpdateZipFile rejects non-zip files, empty files, and files over 20 MB', () => {
  assert.equal(validateUpdateZipFile(null), 'Selecciona un archivo .zip');
  assert.equal(
    validateUpdateZipFile({ name: 'paquete.tar.gz', size: 1024 }),
    'Selecciona un archivo .zip',
  );
  assert.equal(
    validateUpdateZipFile({ name: 'panel.txt', size: 512 }),
    'Selecciona un archivo .zip',
  );
  assert.equal(
    validateUpdateZipFile({ name: 'panel.zip', size: 0 }),
    'El archivo está vacío. Selecciona un archivo .zip válido.',
  );
  assert.equal(
    validateUpdateZipFile({ name: 'panel.zip', size: MAX_UPDATE_ZIP_BYTES + 1 }),
    'El archivo supera 20 MB',
  );
  assert.equal(
    validateUpdateZipFile({ name: 'PANEL-V1.1.0.ZIP', size: MAX_UPDATE_ZIP_BYTES }),
    null,
  );
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(4 * 1024 * 1024), '4.00 MB');
  assert.equal(formatFileSize(15.5 * 1024 * 1024), '15.5 MB');
});

test('canApplySystemUpdate requires valid review AND checked backup box AND idle state', () => {
  const validResult: ResultadoValidacionActualizacion = {
    id: 'upd-1',
    valido: true,
    version_actual: '1.0.0',
    version_nueva: '1.1.0',
    total_archivos: 42,
    archivos_principales: ['index.html'],
    todos_archivos: ['index.html'],
    advertencias: [],
    motivo_error: null,
  };
  const failedResult: ResultadoValidacionActualizacion = {
    ...validResult,
    valido: false,
    motivo_error: 'El paquete no contiene index.html',
  };

  assert.equal(
    canApplySystemUpdate({
      resultado: null,
      aceptoRespaldo: true,
      aplicando: false,
      restaurando: false,
    }),
    false,
  );
  assert.equal(
    canApplySystemUpdate({
      resultado: failedResult,
      aceptoRespaldo: true,
      aplicando: false,
      restaurando: false,
    }),
    false,
  );
  assert.equal(
    canApplySystemUpdate({
      resultado: validResult,
      aceptoRespaldo: false,
      aplicando: false,
      restaurando: false,
    }),
    false,
  );
  assert.equal(
    canApplySystemUpdate({
      resultado: validResult,
      aceptoRespaldo: true,
      aplicando: true,
      restaurando: false,
    }),
    false,
  );
  assert.equal(
    canApplySystemUpdate({
      resultado: validResult,
      aceptoRespaldo: true,
      aplicando: false,
      restaurando: false,
    }),
    true,
  );
});

test('extractVersionFromFilename, formatEstadoActualizacionLabel, and getVersionActualFromHistorial work deterministically', () => {
  assert.equal(extractVersionFromFilename('panel-1.2.0.zip', '1.0.0'), '1.2.0');
  assert.equal(extractVersionFromFilename('paquete-actualizacion.zip', '1.0.0'), '1.1.0');
  assert.equal(extractVersionFromFilename('panel-1.0.0.zip', '1.0.0'), '1.1.0');

  assert.equal(formatEstadoActualizacionLabel('aplicada'), 'Aplicada');
  assert.equal(formatEstadoActualizacionLabel('restaurada'), 'Restaurada');

  const historial: VersionActualizacionSistema[] = [
    {
      id: 'v-3',
      version: '1.0.0',
      fecha: '2026-12-10 14:20',
      aplicado_por: 'Administrador (admin@empresa.mx)',
      estado: 'aplicada',
      es_actual: true,
    },
    {
      id: 'v-2',
      version: '0.9.5',
      fecha: '2026-11-28 09:40',
      aplicado_por: 'Administrador (admin@empresa.mx)',
      estado: 'restaurada',
      es_actual: false,
    },
  ];
  assert.equal(getVersionActualFromHistorial(historial)?.version, '1.0.0');
  assert.equal(getVersionActualFromHistorial([]), null);
});
