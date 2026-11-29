export type NodeKey = 'application' | 'api' | 'database' | 'ml';
export const topologyNodes: Array<{ id: NodeKey; title: string; subtitle: string; position: [number, number, number] }> = [
  { id: 'application', title: 'APPLICATION', subtitle: 'Frontend', position: [-0.9, 0, -1.3] },
  { id: 'api', title: 'API GATEWAY', subtitle: 'Ingress', position: [0.9, 0, -1.3] },
  { id: 'database', title: 'DATABASE', subtitle: 'Telemetry store', position: [-0.9, 0, -2.8] },
  { id: 'ml', title: 'ML SERVICE', subtitle: 'Detector', position: [0.9, 0, -2.8] }
];

export function nodeThreatLevel(node: NodeKey, affected: NodeKey | null): 'normal' | 'alert' {
  return affected === node || (affected === 'api' && node === 'application') ? 'alert' : 'normal';
}
