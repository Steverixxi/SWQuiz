import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateStains } from '../src/core/validate.js';

const ok = {
  stains: { he: { name: 'HE', text: 'Allgemein' } },
  images: { 'images/a.jpg': { stain: 'he', note: 'Bild' } },
};

test('validateStains: gültige Datei hat keine Fehler', () => {
  assert.deepEqual(validateStains(ok, 'stains.json', { hasFile: () => true }), []);
});

test('validateStains: unbekannte Färbung, fehlender Name und fehlendes Bild werden gemeldet', () => {
  const bad = {
    stains: { he: { text: 'ohne Namen' } },
    images: { 'images/a.jpg': { stain: 'azan' }, 'images/b.jpg': { stain: 'he', note: 3 } },
  };
  const errors = validateStains(bad, 'stains.json', { hasFile: (p) => p !== 'images/b.jpg' });
  assert.equal(errors.length, 4);
  assert.match(errors.join('\n'), /stains\.he braucht "name"/);
  assert.match(errors.join('\n'), /Färbung "azan" ist unter "stains" nicht definiert/);
  assert.match(errors.join('\n'), /note muss Text sein/);
  assert.match(errors.join('\n'), /Bild "images\/b\.jpg" nicht gefunden/);
});

test('validateStains: kein Objekt', () => {
  assert.equal(validateStains([], 'stains.json').length, 1);
});
