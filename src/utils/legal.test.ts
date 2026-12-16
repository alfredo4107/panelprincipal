import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessTextosLegales,
  DEFAULT_DATOS_EMPRESA,
  formatFechaLegal,
  formatRolAdminLabel,
  incrementLegalVersion,
  renderDocumentoPreview,
  replaceLegalPlaceholders,
  validateDatosEmpresa,
} from './legal';

test('formatFechaLegal formats ISO dates to Mexican Spanish prose', () => {
  assert.equal(formatFechaLegal('2027-01-01'), '1 de enero de 2027');
  assert.equal(formatFechaLegal('2026-05-01'), '1 de mayo de 2026');
  assert.equal(formatFechaLegal('2027-12-15'), '15 de diciembre de 2027');
  assert.equal(formatFechaLegal(''), '');
});

test('replaceLegalPlaceholders substitutes all 4 markers and preserves blanks', () => {
  const texto =
    'Responsable: [Razón social], con domicilio en [domicilio] y correo de privacidad [correo de privacidad]. Vigencia: [fecha]. Proveedores de [Razón social].';

  const replaced = replaceLegalPlaceholders(texto, {
    razon_social: 'Industrias del Bajío S.A. de C.V.',
    domicilio: 'Blvd. López Mateos 450, León, Guanajuato',
    correo_privacidad: 'datos@bajio.mx',
    fecha_vigor: '2027-01-01',
  });

  assert.equal(
    replaced,
    'Responsable: Industrias del Bajío S.A. de C.V., con domicilio en Blvd. López Mateos 450, León, Guanajuato y correo de privacidad datos@bajio.mx. Vigencia: 1 de enero de 2027. Proveedores de Industrias del Bajío S.A. de C.V..',
  );

  const partial = replaceLegalPlaceholders('Hola [Razón social] en [fecha]', {
    razon_social: '   ',
    domicilio: '',
    correo_privacidad: '',
    fecha_vigor: '2027-01-01',
  });
  assert.equal(partial, 'Hola [Razón social] en 1 de enero de 2027');
});

test('renderDocumentoPreview resolves placeholders without mutating source sections', () => {
  const source = [
    {
      id: 'sec-1',
      titulo: 'Vigencia de [Razón social]',
      contenido: 'Entra en vigor el [fecha]. Escribe a [correo de privacidad].',
    },
  ];
  const preview = renderDocumentoPreview(source, DEFAULT_DATOS_EMPRESA);
  assert.equal(
    preview[0].titulo,
    `Vigencia de ${DEFAULT_DATOS_EMPRESA.razon_social}`,
  );
  assert.ok(preview[0].contenido.includes('1 de enero de 2027'));
  assert.ok(preview[0].contenido.includes('privacidad@empresa.mx'));
  // Original untouched
  assert.equal(source[0].titulo, 'Vigencia de [Razón social]');
});

test('incrementLegalVersion increments minor version cleanly', () => {
  assert.equal(incrementLegalVersion('1.0'), '1.1');
  assert.equal(incrementLegalVersion('1.1'), '1.2');
  assert.equal(incrementLegalVersion('2.9'), '2.10');
  assert.equal(incrementLegalVersion('invalid'), '1.1');
});

test('canAccessTextosLegales allows only superadministrador role', () => {
  assert.equal(canAccessTextosLegales('superadministrador'), true);
  assert.equal(canAccessTextosLegales('administrador_rh'), false);
  assert.equal(canAccessTextosLegales('supervisor'), false);
  assert.equal(canAccessTextosLegales(null), false);
  assert.equal(canAccessTextosLegales(undefined), false);
  assert.equal(formatRolAdminLabel('superadministrador'), 'Superadministrador');
});

test('validateDatosEmpresa validates required fields and email syntax', () => {
  const invalid = validateDatosEmpresa({
    razon_social: '',
    domicilio: '   ',
    correo_privacidad: 'no-es-correo',
    fecha_vigor: '',
  });
  assert.ok(invalid.razon_social);
  assert.ok(invalid.domicilio);
  assert.ok(invalid.correo_privacidad);
  assert.ok(invalid.fecha_vigor);

  const valid = validateDatosEmpresa(DEFAULT_DATOS_EMPRESA);
  assert.deepEqual(valid, {});
});
