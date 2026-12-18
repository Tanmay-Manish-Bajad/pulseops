import test from 'node:test';
import assert from 'node:assert/strict';
import { computeServiceReadiness, validateStatusTransition } from '../src/utils/readiness.js';
import { escapeRegex } from '../src/middleware/validate.js';

test('computeServiceReadiness returns READY when no active incidents exist', () => {
  const result = computeServiceReadiness([
    { status: 'Resolved', severity: 'P1' },
  ]);
  assert.equal(result.readiness, 'READY');
  assert.equal(result.activeIncidents, 0);
  assert.equal(result.blockingCount, 0);
});

test('computeServiceReadiness returns BLOCKED for Open or Investigating P1/P2', () => {
  const result = computeServiceReadiness([
    { status: 'Investigating', severity: 'P1' },
    { status: 'Open', severity: 'P3' },
  ]);
  assert.equal(result.readiness, 'BLOCKED');
  assert.equal(result.activeIncidents, 2);
  assert.equal(result.blockingCount, 1);
});

test('computeServiceReadiness returns CAUTION for Mitigated P1 or Open P3/P4', () => {
  const mitigatedP1 = computeServiceReadiness([{ status: 'Mitigated', severity: 'P1' }]);
  assert.equal(mitigatedP1.readiness, 'CAUTION');
  assert.equal(mitigatedP1.blockingCount, 0);

  const openP4 = computeServiceReadiness([{ status: 'Open', severity: 'P4' }]);
  assert.equal(openP4.readiness, 'CAUTION');
});

test('validateStatusTransition requires resolutionNote when resolving', () => {
  const missingNote = validateStatusTransition('Investigating', 'Resolved', '   ');
  assert.equal(missingNote.valid, false);
  assert.match(missingNote.message, /resolution note/i);

  const withNote = validateStatusTransition('Investigating', 'Resolved', 'Rolled back v2.4.1');
  assert.equal(withNote.valid, true);
});

test('validateStatusTransition blocks invalid jumps from Resolved straight to Mitigated', () => {
  const invalid = validateStatusTransition('Resolved', 'Mitigated', '');
  assert.equal(invalid.valid, false);

  const reopen = validateStatusTransition('Resolved', 'Investigating', '');
  assert.equal(reopen.valid, true);
});

test('escapeRegex escapes special regex metacharacters in search queries', () => {
  assert.equal(escapeRegex('api.v1[prod]+(test)'), 'api\\.v1\\[prod\\]\\+\\(test\\)');
});
