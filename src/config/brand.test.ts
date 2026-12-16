import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_DESCRIPTION,
  APP_NAME,
  DEFAULT_API_URL,
  DEFAULT_FICHAJE_URL,
  DEFAULT_MAIL_FROM,
  DEFAULT_PANEL_URL,
  FICHAJE_URL,
  MAIL_FROM,
  PANEL_URL,
  resolveEnvString,
} from './brand';

test('Atalayas brand constants and default domains are configured correctly', () => {
  assert.equal(APP_NAME, 'Atalayas');
  assert.ok(APP_DESCRIPTION.includes('Atalayas'));
  assert.equal(DEFAULT_PANEL_URL, 'https://panel.atalayas.com.mx');
  assert.equal(DEFAULT_FICHAJE_URL, 'https://fichaje.atalayas.com.mx');
  assert.equal(DEFAULT_API_URL, 'https://api.atalayas.com.mx');
  assert.equal(DEFAULT_MAIL_FROM, 'noreply@atalayas.com.mx');
  assert.equal(PANEL_URL, 'https://panel.atalayas.com.mx');
  assert.equal(FICHAJE_URL, 'https://fichaje.atalayas.com.mx');
  assert.equal(MAIL_FROM, 'noreply@atalayas.com.mx');
});

test('resolveEnvString returns trimmed override or fallback', () => {
  assert.equal(
    resolveEnvString('  avisos@atalayas.com.mx  ', DEFAULT_MAIL_FROM),
    'avisos@atalayas.com.mx',
  );
  assert.equal(resolveEnvString('   ', DEFAULT_MAIL_FROM), DEFAULT_MAIL_FROM);
  assert.equal(resolveEnvString(undefined, DEFAULT_MAIL_FROM), DEFAULT_MAIL_FROM);
});
