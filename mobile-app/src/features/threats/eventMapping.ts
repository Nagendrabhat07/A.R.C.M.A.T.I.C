import type { TelemetryUpdate, ThreatAlert, ThreatRecord } from '../../types/backend';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function mapTelemetry(value: unknown): TelemetryUpdate | null {
  if (!isObject(value) || typeof value.app_id !== 'string' || !isObject(value.security_telemetry)) return null;
  const timestamp = typeof value.timestamp === 'string' ? value.timestamp : undefined;
  const http = isObject(value.http_context) ? value.http_context : undefined;
  return {
    app_id: value.app_id,
    security_telemetry: value.security_telemetry,
    timestamp: timestamp ?? new Date().toISOString(),
    ...(http ? { http_context: {
      ...(typeof http.path === 'string' ? { path: http.path } : {}),
      ...(typeof http.method === 'string' ? { method: http.method } : {}),
      ...(typeof http.ip === 'string' ? { ip: http.ip } : {})
    } } : {})
  };
}

export function mapThreat(value: unknown, receivedAt = new Date().toISOString()): ThreatRecord | null {
  if (!isObject(value) || value.attack_detected !== true) return null;
  const numeric = typeof value.confidence === 'number' && Number.isFinite(value.confidence)
    ? Math.max(0, Math.min(1, value.confidence)) : undefined;
  const vector = isObject(value.visual_spatial_vector) ? value.visual_spatial_vector : undefined;
  const drivers = Array.isArray(value.top_drivers) ? value.top_drivers.flatMap((driver) => {
    if (!isObject(driver)) return [];
    return [{ ...(typeof driver.feature === 'string' ? { feature: driver.feature.slice(0, 120) } : {}),
      ...(typeof driver.impact === 'number' && Number.isFinite(driver.impact) ? { impact: driver.impact } : {}) }];
  }).slice(0, 8) : undefined;
  const alert: ThreatAlert = {
    attack_detected: true,
    ...(typeof value.app_id === 'string' ? { app_id: value.app_id.slice(0, 160) } : {}),
    ...(typeof value.attack_type === 'string' ? { attack_type: value.attack_type.slice(0, 120) } : {}),
    ...(typeof value.severity === 'string' ? { severity: value.severity.slice(0, 40).toUpperCase() } : {}),
    ...(numeric !== undefined ? { confidence: numeric } : {}),
    ...(typeof value.timestamp === 'string' ? { timestamp: value.timestamp } : {}),
    ...(vector ? { visual_spatial_vector: {
      ...(typeof vector.x === 'number' && Number.isFinite(vector.x) ? { x: vector.x } : {}),
      ...(typeof vector.y === 'number' && Number.isFinite(vector.y) ? { y: vector.y } : {}),
      ...(typeof vector.z === 'number' && Number.isFinite(vector.z) ? { z: vector.z } : {})
    } } : {}),
    ...(drivers ? { top_drivers: drivers } : {})
  };
  // Current backend does not provide a service identifier. This explicit display mapping
  // routes an unscoped detector alert to the API/application region; it is not attribution.
  return { ...alert, receivedAt, visualizationNode: 'api' };
}
