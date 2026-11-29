import type { TelemetryUpdate, ThreatRecord } from '../../types/backend';

export type SecurityState = {
  telemetry: TelemetryUpdate | null;
  threats: ThreatRecord[];
};

export const initialSecurityState: SecurityState = { telemetry: null, threats: [] };

export function securityReducer(state: SecurityState, action:
  | { type: 'telemetry'; payload: TelemetryUpdate }
  | { type: 'hydrate'; telemetry: TelemetryUpdate | null; threats: ThreatRecord[] }
  | { type: 'threat'; payload: ThreatRecord }
  | { type: 'clear' }): SecurityState {
  if (action.type === 'telemetry') return { ...state, telemetry: action.payload };
  if (action.type === 'hydrate') return { telemetry: action.telemetry, threats: action.threats.slice(0, 50) };
  if (action.type === 'clear') return initialSecurityState;
  const id = `${action.payload.app_id ?? ''}:${action.payload.timestamp ?? action.payload.receivedAt}:${action.payload.attack_type ?? ''}`;
  if (state.threats.some((threat) => `${threat.app_id ?? ''}:${threat.timestamp ?? threat.receivedAt}:${threat.attack_type ?? ''}` === id)) return state;
  return { ...state, threats: [action.payload, ...state.threats].slice(0, 50) };
}
