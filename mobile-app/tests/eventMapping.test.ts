import test from 'node:test';
import assert from 'node:assert/strict';
import { mapTelemetry, mapThreat } from '../src/features/threats/eventMapping';
import { initialSecurityState, securityReducer } from '../src/features/threats/reducer';

test('maps SDK telemetry separately from ML threat events', () => {
  const mapped = mapTelemetry({ app_id: 'arc-proj-a', security_telemetry: { cpu_load: 21 }, timestamp: '2026-01-01T00:00:00Z' });
  assert.deepEqual(mapped, { app_id: 'arc-proj-a', security_telemetry: { cpu_load: 21 }, timestamp: '2026-01-01T00:00:00Z' });
  assert.equal(mapTelemetry({ attack_type: 'SQLI' }), null);
});

test('rejects malformed/benign alerts and sanitizes valid model alerts', () => {
  assert.equal(mapThreat(null), null);
  assert.equal(mapThreat({ attack_detected: false }), null);
  const threat = mapThreat({ attack_detected: true, attack_type: '<SQLi>', severity: 'high', confidence: 4, top_drivers: [null] }, 'now');
  assert.equal(threat?.attack_type, '<SQLi>');
  assert.equal(threat?.confidence, 1);
  assert.equal(threat?.visualizationNode, 'api');
  assert.deepEqual(threat?.top_drivers, []);
});

test('deduplicates threats in application state', () => {
  const item = mapThreat({ attack_detected: true, attack_type: 'XSS', timestamp: 'event-1' }, 'received');
  assert.ok(item);
  const validItem = item!;
  const once = securityReducer(initialSecurityState, { type: 'threat', payload: validItem });
  assert.equal(securityReducer(once, { type: 'threat', payload: validItem }), once);
});
