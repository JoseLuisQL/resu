const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyDocument } = require('../src/modules/classifier/keywordClassifier');

test('detecta documento relevante por frase fuerte', () => {
  const result = classifyDocument({
    title: 'Plan Nacional de Vacunacion contra el Virus del Papiloma Humano',
    summary: '',
    pdfText: ''
  });

  assert.equal(result.isRelevant, true);
  assert.ok(result.relevanceScore >= 80);
});

test('detecta documento relevante por combinacion de vacunacion y contexto', () => {
  const result = classifyDocument({
    title: 'Actualizacion del esquema nacional de vacunacion',
    summary: 'Medidas para prevenir cancer de cuello uterino en adolescentes',
    pdfText: ''
  });

  assert.equal(result.isRelevant, true);
});

test('ignora documento administrativo sin contexto', () => {
  const result = classifyDocument({
    title: 'Designar a la directora ejecutiva de telemedicina',
    summary: 'Resolucion ministerial administrativa',
    pdfText: ''
  });

  assert.equal(result.isRelevant, false);
});
