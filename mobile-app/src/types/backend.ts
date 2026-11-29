export type Project = {
  projectId: string;
  appName: string;
  createdAt: string;
};

// Based on SDK TelemetryBuilder + backend processTelemetry/ML output.
export type TelemetryUpdate = {
  app_id: string;
  security_telemetry: Record<string, unknown>;
  http_context?: { path?: string; method?: string; ip?: string };
  timestamp: string;
};

export type ThreatAlert = {
  app_id?: string;
  attack_detected?: boolean;
  attack_type?: string;
  severity?: string;
  confidence?: number;
  timestamp?: string;
  visual_spatial_vector?: { x?: number; y?: number; z?: number };
  top_drivers?: Array<{ feature?: string; impact?: number }>;
};

export type ThreatRecord = ThreatAlert & {
  receivedAt: string;
  visualizationNode: 'api' | 'application';
};
