import React, { useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  ViroAmbientLight,
  ViroAnimations,
  ViroARScene,
  Viro3DObject,
  ViroDirectionalLight,
  ViroMaterials,
  ViroNode,
  ViroParticleEmitter,
  ViroPolyline,
  ViroSphere,
  ViroText,
} from '@reactvision/react-viro';
import type { ViroAnchor, ViroARHitTestResult, ViroTrackingReason, ViroTrackingState } from '@reactvision/react-viro';
import { topologyNodes, type NodeKey } from '../topology/model';

ViroMaterials.createMaterials({
  shell: { diffuseColor: '#091923', lightingModel: 'Phong' },
  shellEdge: { diffuseColor: '#163B4B', lightingModel: 'Phong' },
  glass: { diffuseColor: '#102B3A', lightingModel: 'Phong' },
  cyan: { diffuseColor: '#42E8F2', lightingModel: 'Constant' },
  blue: { diffuseColor: '#168DCB', lightingModel: 'Constant' },
  teal: { diffuseColor: '#36BFA7', lightingModel: 'Constant' },
  alert: { diffuseColor: '#F05245', lightingModel: 'Constant' },
  threatShell: { diffuseColor: '#49201F', lightingModel: 'Phong' },
  platform: { diffuseColor: '#06121D', lightingModel: 'Phong' },
  cyanGlass: { diffuseColor: '#46F8EE', lightingModel: 'Constant', blendMode: 'Add' },
  amber: { diffuseColor: '#FFB642', lightingModel: 'Constant', blendMode: 'Add' },
  threatRed: { diffuseColor: '#FF365F', lightingModel: 'Constant', blendMode: 'Add' },
  attackPurple: { diffuseColor: '#BC55FF', lightingModel: 'Constant', blendMode: 'Add' },
  attackOrange: { diffuseColor: '#FF9D36', lightingModel: 'Constant', blendMode: 'Add' }
});

ViroAnimations.registerAnimations({
  arcmaticThreatPulse: [
    { properties: { scaleX: 1.06, scaleY: 1.06, scaleZ: 1.06 }, duration: 700, easing: 'EaseInEaseOut' },
    { properties: { scaleX: 1, scaleY: 1, scaleZ: 1 }, duration: 700, easing: 'EaseInEaseOut' }
  ],
  arcmaticSlowSpin: [
    { properties: { rotateY: '+=360' }, duration: 52000, easing: 'Linear' }
  ],
  arcmaticAmberSpin: [
    { properties: { rotateX: '+=360' }, duration: 61000, easing: 'Linear' }
  ],
  arcmaticThreatSpin: [
    { properties: { rotateY: '+=360' }, duration: 36000, easing: 'Linear' }
  ],
  arcmaticSpherePulse: [
    { properties: { scaleX: 1.018, scaleY: 1.018, scaleZ: 1.018 }, duration: 2200, easing: 'EaseInEaseOut' },
    { properties: { scaleX: 0.992, scaleY: 0.992, scaleZ: 0.992 }, duration: 2200, easing: 'EaseInEaseOut' }
  ],
  arcmaticSuspiciousPulse: [
    { properties: { scaleX: 1.025, scaleY: 0.99, scaleZ: 1.025 }, duration: 1750, easing: 'EaseInEaseOut' },
    { properties: { scaleX: 0.99, scaleY: 1.02, scaleZ: 0.99 }, duration: 1750, easing: 'EaseInEaseOut' }
  ],
  arcmaticThreatPulseFast: [
    { properties: { scaleX: 1.04, scaleY: 1.04, scaleZ: 1.04 }, duration: 620, easing: 'EaseInEaseOut' },
    { properties: { scaleX: 0.99, scaleY: 0.99, scaleZ: 0.99 }, duration: 620, easing: 'EaseInEaseOut' }
  ],
  arcmaticOrbitFast: [
    { properties: { rotateY: '+=360' }, duration: 11500, easing: 'Linear' }
  ],
  arcmaticOrbitSlow: [
    { properties: { rotateY: '+=360' }, duration: 24500, easing: 'Linear' }
  ],
  arcmaticFramePulse: [
    { properties: { rotateZ: '+=360' }, duration: 9200, easing: 'Linear' }
  ],
  arcmaticBlink: [
    { properties: { scaleX: 0.62, scaleY: 0.62, scaleZ: 0.62, opacity: 0.35 }, duration: 520, easing: 'EaseInEaseOut' },
    { properties: { scaleX: 1, scaleY: 1, scaleZ: 1, opacity: 1 }, duration: 520, easing: 'EaseInEaseOut' }
  ],
  arcmaticServerScan: [
    { properties: { positionY: -0.18 }, duration: 1, easing: 'Linear' },
    { properties: { positionY: 0.18 }, duration: 1800, easing: 'Linear' },
    { properties: { positionY: -0.18 }, duration: 1, easing: 'Linear' }
  ],
  arcmaticNetworkBeam: [
    { properties: { opacity: 0.34 }, duration: 1, easing: 'Linear' },
    { properties: { opacity: 0.9 }, duration: 760, easing: 'EaseInEaseOut' },
    { properties: { opacity: 0.34 }, duration: 760, easing: 'EaseInEaseOut' }
  ],
  arcmaticBeamPulse: [
    { properties: { positionX: -0.3, positionY: 0.08, positionZ: 0.18, opacity: 1 }, duration: 1, easing: 'Linear' },
    { properties: { positionX: -0.01, positionY: 0, positionZ: 0.14, opacity: 0.35 }, duration: 790, easing: 'Linear' },
    { properties: { positionX: -0.3, positionY: 0.08, positionZ: 0.18, opacity: 1 }, duration: 1, easing: 'Linear' }
  ],
  arcmaticDdosImpact: [
    { properties: { scaleX: 0.28, scaleY: 0.28, scaleZ: 0.28, opacity: 0.95 }, duration: 1, easing: 'Linear' },
    { properties: { scaleX: 1.12, scaleY: 1.12, scaleZ: 1.12, opacity: 0.08 }, duration: 340, easing: 'EaseOut' },
    { properties: { scaleX: 0.28, scaleY: 0.28, scaleZ: 0.28, opacity: 0.95 }, duration: 560, easing: 'EaseIn' }
  ],
  arcmaticCoreRotate: [
    { properties: { rotateZ: '+=360' }, duration: 27000, easing: 'Linear' }
  ],
  arcmaticImpactCore: [
    { properties: { scaleX: 1, scaleY: 1, scaleZ: 1 }, duration: 1, easing: 'Linear' },
    { properties: { scaleX: 1.22, scaleY: 1.22, scaleZ: 1.22 }, duration: 180, easing: 'EaseOut' },
    { properties: { scaleX: 1, scaleY: 1, scaleZ: 1 }, duration: 650, easing: 'EaseInEaseOut' }
  ],
  arcmaticImpactModel: [
    { properties: { positionX: 0, positionY: 0 }, duration: 1, easing: 'Linear' },
    { properties: { positionX: 0.012, positionY: -0.006 }, duration: 70, easing: 'EaseOut' },
    { properties: { positionX: -0.009, positionY: 0.005 }, duration: 90, easing: 'EaseInEaseOut' },
    { properties: { positionX: 0.005, positionY: -0.003 }, duration: 80, easing: 'EaseInEaseOut' },
    { properties: { positionX: 0, positionY: 0 }, duration: 650, easing: 'EaseOut' }
  ],
  arcmaticCorePulse: [
    { properties: { scaleX: 1.08, scaleY: 1.08, scaleZ: 1.08 }, duration: 1800, easing: 'EaseInEaseOut' },
    { properties: { scaleX: 0.97, scaleY: 0.97, scaleZ: 0.97 }, duration: 1800, easing: 'EaseInEaseOut' }
  ],
  arcmaticOrbit: [
    { properties: { rotateZ: '+=360' }, duration: 18000, easing: 'Linear' }
  ],
  arcmaticOrbitX: [
    { properties: { rotateX: '+=360' }, duration: 24000, easing: 'Linear' }
  ],
  arcmaticOrbitY: [
    { properties: { rotateY: '+=360' }, duration: 20000, easing: 'Linear' }
  ],
  arcmaticEffectFade: [
    { properties: { opacity: 0 }, duration: 420, easing: 'EaseOut' }
  ]
});

interface InfrastructureProps {
  alertNode: NodeKey | null;
  selectedNode: NodeKey | null;
  attackType?: string;
  attackEventId?: number;
  demoMode: boolean;
  demoVisuals: boolean;
  statusGap: number;
  quality: RenderingQuality;
  onNodeSelect?: (node: NodeKey) => void;
}

const arNodePositions: Record<NodeKey, [number, number, number]> = {
  application: [-0.55, 0.48, 0],
  api: [0.55, 0.48, 0],
  database: [-0.55, -0.48, 0],
  ml: [0.55, -0.48, 0]
};
const topologyConnections: [[number, number, number], [number, number, number]][] = [
  [[-0.55, 0.48, -0.02], [0.55, 0.48, -0.02]],
  [[-0.55, -0.48, -0.02], [0.55, -0.48, -0.02]],
  [[-0.55, 0.48, -0.02], [-0.55, -0.48, -0.02]],
  [[0.55, 0.48, -0.02], [0.55, -0.48, -0.02]],
  [[-0.55, 0.48, -0.02], [0.55, -0.48, -0.02]],
  [[0.55, 0.48, -0.02], [-0.55, -0.48, -0.02]]
];
const topologyLinks: [number, number, number][][] = topologyConnections.map(([start, end]) =>
  Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const bow = Math.sin(Math.PI * t) * 0.12;
    return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t, start[2] + (end[2] - start[2]) * t + bow];
  })
);

function Ring({ radius, z, material = 'cyan', thickness = 0.012 }: { radius: number; z: number; material?: string; thickness?: number }) {
  const points: [number, number, number][] = Array.from({ length: 49 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
  });
  return <ViroPolyline points={points} thickness={thickness} materials={[material]} />;
}

function OrbitRing({ radius, tilt, material, thickness = 0.004 }: { radius: number; tilt: number; material: string; thickness?: number }) {
  const radians = tilt * Math.PI / 180;
  const points: [number, number, number][] = Array.from({ length: 49 }, (_, i) => {
    const angle = i / 48 * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius * Math.cos(radians), Math.sin(angle) * radius * Math.sin(radians)];
  });
  return <ViroPolyline points={points} thickness={thickness} materials={[material]} />;
}

const pulseAnimation = { name: 'arcmaticCorePulse', loop: true, run: true };
const orbitAnimation = { name: 'arcmaticOrbit', loop: true, run: true };
const threatAnimation = { name: 'arcmaticThreatPulse', loop: true, run: true };
const impactAnimation = { name: 'arcmaticDdosImpact', loop: true, run: true, delay: 760 };
const coreImpactAnimation = { name: 'arcmaticImpactCore', loop: true, run: true, delay: 760 };
const networkBeamAnimation = { name: 'arcmaticNetworkBeam', loop: true, run: true };
const impactModelAnimation = { name: 'arcmaticImpactModel', loop: true, run: true };
const orbitXAnimation = { name: 'arcmaticOrbitX', loop: true, run: true };
const orbitYAnimation = { name: 'arcmaticOrbitY', loop: true, run: true };
const sphereModels = {
  HEALTHY: require('../../../assets/models/sphere_healthy.glb'),
  SUSPICIOUS: require('../../../assets/models/sphere_suspicious.glb'),
  THREAT: require('../../../assets/models/sphere_threat.glb')
};
const orbitRingModel = require('../../../assets/models/orbit_ring.glb');
const glowParticle = require('../../../assets/particles/glow_dot.png');

function OrbitingGlbRing({ tilt, axis, scale, animate = true }: { tilt: [number, number, number]; axis: 'x' | 'y'; scale: number; animate?: boolean }) {
  return <ViroNode rotation={tilt} animation={animate ? axis === 'x' ? orbitXAnimation : orbitYAnimation : undefined}>
    <Viro3DObject type="GLB" source={orbitRingModel} scale={[scale, scale, scale]} />
  </ViroNode>;
}

function SphereParticles({ color, quality, active = false }: { color: string; quality: RenderingQuality; active?: boolean }) {
  if (quality === 'performance') return null;
  const rate = quality === 'high' ? 3 : 1;
  const maxParticles = active ? (quality === 'high' ? 14 : 6) : (quality === 'high' ? 8 : 3);
  return <ViroParticleEmitter
    position={[0, 0, 0]}
    run
    loop
    image={{ source: glowParticle, width: 0.025, height: 0.025, bloomThreshold: 0.8 }}
    blendMode="Add"
    spawnBehavior={{ emissionRatePerSecond: [rate, rate + 1], particleLifetime: [1100, 1900], maxParticles, spawnVolume: { shape: 'Sphere', params: [0.105], spawnOnSurface: true } }}
    particleAppearance={{ color: { initialRange: [color, color] }, opacity: { initialRange: [0.15, 0.75] }, scale: { initialRange: [[0.012,0.012,0.012],[0.024,0.024,0.024]] } }}
    particlePhysics={{ velocity: { initialRange: [[-0.035,-0.035,-0.035],[0.035,0.035,0.035]] } }}
  />;
}

function OrbitalParticle({ material, tilt, slow = false, delay = 0 }: { material: string; tilt: [number, number, number]; slow?: boolean; delay?: number }) {
  return <ViroNode rotation={tilt}>
    <ViroNode animation={{ name: slow ? 'arcmaticOrbitSlow' : 'arcmaticOrbitFast', loop: true, run: true, delay }}>
      <ViroNode position={[0.108, 0, 0]}><ViroSphere radius={0.008} materials={[material]} /></ViroNode>
    </ViroNode>
  </ViroNode>;
}

function StatusSphere({ x, y, label, subtitle, quality, active = false }: { x: number; y: number; label: 'HEALTHY' | 'SUSPICIOUS' | 'THREAT'; subtitle: string; quality: RenderingQuality; active?: boolean }) {
  const particleColor = label === 'HEALTHY' ? '#70F8FF' : label === 'SUSPICIOUS' ? '#FFD074' : '#FF496B';
  const particleMaterial = label === 'HEALTHY' ? 'cyanGlass' : label === 'SUSPICIOUS' ? 'amber' : 'threatRed';
  const animate = quality !== 'performance';
  const rotation = label === 'HEALTHY' ? 'arcmaticSlowSpin' : label === 'SUSPICIOUS' ? 'arcmaticAmberSpin' : 'arcmaticThreatSpin';
  const pulse = active ? 'arcmaticThreatPulseFast' : label === 'SUSPICIOUS' ? 'arcmaticSuspiciousPulse' : 'arcmaticSpherePulse';
  const ringScale = label === 'THREAT' ? 0.103 : 0.105;
  const ringCount = quality === 'performance' ? 0 : 2;
  const orbitParticleCount = quality === 'high' ? 2 : quality === 'balanced' ? 1 : 0;
  return <ViroNode position={[x, y, 0]}>
    <ViroNode animation={animate ? { name: pulse, run: true, loop: true } : undefined}>
      <Viro3DObject type="GLB" source={sphereModels[label]} scale={[0.09, 0.09, 0.09]} animation={{ name: rotation, run: true, loop: true }} />
    </ViroNode>
    {ringCount > 0 && <OrbitingGlbRing tilt={[34, 0, 0]} axis="x" scale={ringScale} animate={animate} />}
    {ringCount > 1 && <OrbitingGlbRing tilt={[-48, 25, 0]} axis="y" scale={ringScale * 0.94} animate={animate} />}
    {orbitParticleCount >= 1 && <OrbitalParticle material={particleMaterial} tilt={[8, 0, 12]} slow={label === 'HEALTHY'} />}
    {orbitParticleCount >= 2 && <OrbitalParticle material={particleMaterial} tilt={[48, 16, 0]} slow={label === 'SUSPICIOUS'} delay={370} />}
    {label === 'THREAT' && quality === 'high' && <OrbitalParticle material={particleMaterial} tilt={[-32, 34, 12]} delay={210} />}
    <SphereParticles color={particleColor} quality={quality} active={active} />
    <ViroText text={demoVisualsLabel(label, subtitle)} position={[0, -0.19, 0.015]} scale={[0.075, 0.075, 0.075]} style={{ fontFamily: 'Arial', fontSize: 11, color: label === 'HEALTHY' ? '#73FFF0' : label === 'SUSPICIOUS' ? '#FFC45D' : '#FF627A', textAlign: 'center', fontWeight: 'bold' }} />
    <ViroText text={subtitle} position={[0, -0.235, 0.015]} scale={[0.05, 0.05, 0.05]} style={{ fontFamily: 'Arial', fontSize: 8, color: '#99B8C5', textAlign: 'center' }} />
  </ViroNode>;
}

function demoVisualsLabel(label: 'HEALTHY' | 'SUSPICIOUS' | 'THREAT', subtitle: string) {
  return subtitle === 'DEMO' ? label : 'UNKNOWN';
}

function SecurityStateLegend({ hasThreat, demoVisuals, gap, quality }: { hasThreat: boolean; demoVisuals: boolean; gap: number; quality: RenderingQuality }) {
  return <ViroNode>
    <StatusSphere x={-gap} y={0.34} label="HEALTHY" subtitle={demoVisuals ? 'DEMO' : 'UNKNOWN'} quality={quality} />
    <StatusSphere x={gap} y={0.34} label="SUSPICIOUS" subtitle={demoVisuals ? 'DEMO' : 'UNKNOWN'} quality={quality} />
    <StatusSphere x={0} y={0.06} label="THREAT" subtitle={hasThreat ? 'EVENT' : demoVisuals ? 'DEMO' : 'UNKNOWN'} active={hasThreat} quality={quality} />
    <ViroText text={demoVisuals ? 'DEMO VISUALS · NO PROJECT SELECTED' : 'PROJECT TELEMETRY · UNKNOWN WITHOUT DATA'} position={[0, 0.54, 0.02]} scale={[0.048, 0.048, 0.048]} style={{ fontFamily: 'Arial', fontSize: 8, color: '#8DB7C3', textAlign: 'center' }} />
  </ViroNode>;
}

function velocityRange(velocity: [number, number, number], variation = 0.18): [number[], number[]] {
  const low = velocity.map((value) => Math.max(-ATTACK_LOCAL_LIMIT, Math.min(value * (1 - variation), value * (1 + variation))));
  const high = velocity.map((value) => Math.min(ATTACK_LOCAL_LIMIT, Math.max(value * (1 - variation), value * (1 + variation))));
  return [low, high];
}

function AttackParticles({ color, quality, position, velocity, count, lifetime = [500, 750] }: { color: string; quality: RenderingQuality; position: [number, number, number]; velocity: [number, number, number]; count: number; lifetime?: [number, number] }) {
  const bounded = (point: number[]) => point.length === 3 && point.every((value) => Number.isFinite(value) && Math.abs(value) <= 0.45);
  if (!bounded(position) || !bounded(velocity) || count < 1 || count > 8 || lifetime[0] < 100 || lifetime[1] > 1200) return null;
  const rate = quality === 'high' ? count : quality === 'balanced' ? Math.max(1, Math.floor(count / 2)) : 1;
  const maxParticles = Math.min(16, quality === 'high' ? count * 2 : quality === 'balanced' ? count : 3);
  const [velocityMin, velocityMax] = velocityRange(velocity);
  return <ViroParticleEmitter
    position={position}
    run
    loop
    image={{ source: glowParticle, width: 0.03, height: 0.03, bloomThreshold: 0.75 }}
    blendMode="Add"
    spawnBehavior={{ emissionRatePerSecond: [rate, rate], particleLifetime: lifetime, maxParticles, spawnVolume: { shape: 'Box', params: [0.012, 0.012, 0.012] } }}
    particleAppearance={{ color: { initialRange: [color, color] }, opacity: { initialRange: [0.8, 1] }, scale: { initialRange: [[0.015,0.015,0.015],[0.035,0.035,0.035]] } }}
    particlePhysics={{ velocity: { initialRange: [velocityMin, velocityMax] } }}
  />;
}

function NetworkTraffic({ start, end, color = '#48EFF2', speed, quality }: { start: [number, number, number]; end: [number, number, number]; color?: string; speed: number; quality: RenderingQuality }) {
  const delta = end.map((value, index) => value - start[index]);
  const length = Math.hypot(...delta);
  if (start.some((value) => !Number.isFinite(value) || Math.abs(value) > 0.6) || end.some((value) => !Number.isFinite(value) || Math.abs(value) > 0.6) || length < 0.05 || !Number.isFinite(speed) || speed <= 0 || speed > 0.45) return null;
  const velocity = delta.map((value) => value / length * speed) as [number, number, number];
  const [velocityMin, velocityMax] = velocityRange(velocity, 0.08);
  const flightMs = length / speed * 1000;
  const cap = quality === 'high' ? 4 : quality === 'balanced' ? 3 : 2;
  const rate = quality === 'high' ? 2.6 : quality === 'balanced' ? 1.8 : 1;
  return <ViroParticleEmitter
    position={start}
    run
    loop
    image={{ source: glowParticle, width: 0.022, height: 0.022, bloomThreshold: 0.8 }}
    blendMode="Add"
    spawnBehavior={{ emissionRatePerSecond: [rate, rate], particleLifetime: [flightMs * 0.94, flightMs * 1.04], maxParticles: cap, spawnVolume: { shape: 'Box', params: [0.01, 0.01, 0.01] } }}
    particleAppearance={{ color: { initialRange: [color, color] }, opacity: { initialRange: [0.95, 1] }, scale: { initialRange: [[0.012, 0.012, 0.012], [0.02, 0.02, 0.02]] } }}
    particlePhysics={{ velocity: { initialRange: [velocityMin, velocityMax] } }}
  />;
}

const ATTACK_LOCAL_LIMIT = 0.45;
const attackFade = { name: 'arcmaticEffectFade', run: true, loop: false };

function isSafeAttackPoint(point: [number, number, number]) {
  return point.length === 3 && point.every((value) => Number.isFinite(value) && Math.abs(value) <= ATTACK_LOCAL_LIMIT);
}

function AttackLine({ points, material = 'threatRed', thickness = 0.012 }: { points: [number, number, number][]; material?: string; thickness?: number }) {
  if (points.length < 2 || points.some((point) => !isSafeAttackPoint(point)) || !Number.isFinite(thickness) || thickness > 0.02) return null;
  return <ViroPolyline points={points} thickness={thickness} materials={[material]} />;
}

function useAttackLifetime(durationMs = 2200) {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), durationMs - 450);
    const removeTimer = setTimeout(() => setVisible(false), durationMs);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [durationMs]);
  return { visible, fading, finish: () => setVisible(false) };
}

function TimedAttack({ children, durationMs = 2200 }: { children: React.ReactNode; durationMs?: number }) {
  const lifetime = useAttackLifetime(durationMs);
  if (!lifetime.visible) return null;
  return <ViroNode animation={lifetime.fading ? { ...attackFade, onFinish: lifetime.finish } : undefined}>{children}</ViroNode>;
}

function SqlInjectionEffect({ quality }: { quality: RenderingQuality }) {
  return <TimedAttack>
    <AttackLine points={[[-0.36, 0.23, 0.12], [-0.22, 0.14, 0.12], [-0.1, 0.05, 0.12], [0, 0, 0.12]]} thickness={0.016} />
    {quality !== 'performance' && <ViroNode animation={orbitAnimation}><OrbitRing radius={0.26} tilt={22} material="threatRed" thickness={0.009} /></ViroNode>}
    <AttackParticles color="#FF365F" quality={quality} position={[-0.18, 0.12, 0.14]} velocity={[0.18, -0.12, 0]} count={4} />
  </TimedAttack>;
}

function CommandInjectionEffect({ quality }: { quality: RenderingQuality }) {
  return <TimedAttack>
    <AttackLine material="attackPurple" points={[[0, 0.3, 0.1], [-0.12, 0.18, 0.12], [-0.04, 0.06, 0.13], [-0.16, -0.08, 0.11]]} />
    <AttackLine material="attackPurple" points={[[-0.12, 0.18, 0.12], [0.08, 0.22, 0.12], [0.18, 0.1, 0.1]]} />
    {quality === 'high' && <AttackLine material="attackPurple" points={[[0.08, 0.22, 0.12], [0.02, 0.04, 0.13], [0.2, -0.12, 0.1]]} thickness={0.01} />}
    <AttackParticles color="#BC55FF" quality={quality} position={[-0.08, 0.1, 0.14]} velocity={[0.08, 0.08, 0]} count={4} />
  </TimedAttack>;
}

function XssEffect({ quality }: { quality: RenderingQuality }) {
  return <TimedAttack>
    {quality !== 'performance' && <ViroNode animation={orbitAnimation}><OrbitRing radius={0.25} tilt={34} material="attackOrange" thickness={0.009} /></ViroNode>}
    <ViroText text="</>" position={[0, 0.2, 0.16]} scale={[0.08, 0.08, 0.08]} style={{ fontFamily: 'monospace', fontSize: 16, color: '#FFAE48', textAlign: 'center', fontWeight: 'bold' }} />
    <ViroText text="{ xss }" position={[-0.22, -0.16, 0.16]} scale={[0.05, 0.05, 0.05]} style={{ fontFamily: 'monospace', fontSize: 11, color: '#FFC56C', textAlign: 'center' }} />
    <AttackParticles color="#FF9D36" quality={quality} position={[0, 0, 0.12]} velocity={[0.04, 0.02, 0]} count={4} />
  </TimedAttack>;
}

function DdosEffect({ quality }: { quality: RenderingQuality }) {
  return <TimedAttack durationMs={3000}>
    <ViroNode animation={networkBeamAnimation}>
      <AttackLine points={[[-0.32, 0.11, 0.2], [-0.22, 0.08, 0.18], [-0.12, 0.04, 0.16], [-0.02, 0.01, 0.14]]} thickness={0.018} />
    </ViroNode>
    {[0, 1, 2].map((index) => <ViroNode key={index} animation={{ name: 'arcmaticBeamPulse', loop: true, run: true, delay: index * 260 }}>
      <ViroSphere radius={0.014} materials={["threatRed"]} />
    </ViroNode>)}
    <AttackParticles color="#FF365F" quality={quality} position={[-0.3, 0.08, 0.18]} velocity={[0.38, -0.12, -0.05]} count={6} lifetime={[850, 1000]} />
    <ViroNode position={[-0.01, 0, 0.2]} animation={impactAnimation}>
      <Ring radius={0.17} z={0} material="threatRed" thickness={0.009} />
    </ViroNode>
    <ViroNode position={[-0.01, 0, 0.14]} animation={coreImpactAnimation}>
      <ViroSphere radius={0.032} materials={["threatRed"]} />
    </ViroNode>
  </TimedAttack>;
}

function PathTraversalEffect({ quality }: { quality: RenderingQuality }) {
  return <TimedAttack>
    <AttackLine material="attackOrange" points={[[-0.3, 0.27, 0.1], [-0.16, 0.14, 0.1], [-0.02, 0.14, 0.1], [0.12, 0.01, 0.1], [0.26, -0.12, 0.1]]} />
    <ViroText text="/ .. / file" position={[0, 0.24, 0.14]} scale={[0.06, 0.06, 0.06]} style={{ fontFamily: 'monospace', fontSize: 11, color: '#FFAF4C', textAlign: 'center' }} />
    <AttackParticles color="#FF9D36" quality={quality} position={[-0.25, 0.22, 0.12]} velocity={[0.2, -0.16, 0]} count={3} />
  </TimedAttack>;
}

function AttackVfx({ attackType, quality }: { attackType?: string; quality: RenderingQuality }) {
  const kind = (attackType ?? '').toUpperCase().replace(/[\s-]+/g, '_');
  if (kind.includes('SQL')) return <SqlInjectionEffect quality={quality} />;
  if (kind.includes('COMMAND')) return <CommandInjectionEffect quality={quality} />;
  if (kind.includes('XSS') || kind.includes('CROSS_SITE')) return <XssEffect quality={quality} />;
  if (kind.includes('DDOS')) return <DdosEffect quality={quality} />;
  if (kind.includes('PATH') || kind.includes('TRAVERS')) return <PathTraversalEffect quality={quality} />;
  return null;
}

const topologyModels: Record<NodeKey, number> = {
  application: require('../../../assets/models/application_server.glb'),
  api: require('../../../assets/models/api_gateway.glb'),
  database: require('../../../assets/models/database.glb'),
  ml: require('../../../assets/models/ml_engine.glb')
};
const topologyScales: Record<NodeKey, number> = { application: 0.62, api: 0.66, database: 0.58, ml: 0.62 };

function InfrastructureAsset({ node, onSelect, active, impact }: { node: NodeKey; onSelect: () => void; active: boolean; impact: boolean }) {
  return <Viro3DObject
    type="GLB"
    source={topologyModels[node]}
    scale={[topologyScales[node], topologyScales[node], topologyScales[node]]}
    animation={impact ? impactModelAnimation : active ? threatAnimation : undefined}
    onClick={onSelect}
  />;
}

function ServerDynamics({ quality }: { quality: RenderingQuality }) {
  return <>
    {[-0.21, 0, 0.21].map((y, index) => <ViroNode key={y} position={[0.145, y, 0.157]} animation={{ name: 'arcmaticBlink', run: true, loop: true, delay: index * 240 }}>
      <ViroSphere radius={0.012} materials={[index === 1 ? 'cyanGlass' : 'blue']} />
    </ViroNode>)}
    {quality !== 'performance' && <ViroNode position={[0, -0.17, 0.16]} animation={{ name: 'arcmaticServerScan', run: true, loop: true }}>
      <ViroPolyline points={[[-0.2, 0, 0], [0.2, 0, 0]]} thickness={0.004} materials={["cyanGlass"]} />
    </ViroNode>}
  </>;
}

function GatewayDynamics({ quality }: { quality: RenderingQuality }) {
  return <>
    <ViroNode position={[0, 0, 0.035]} animation={{ name: 'arcmaticCoreRotate', run: true, loop: true }}>
      <Viro3DObject type="GLB" source={orbitRingModel} scale={[0.072, 0.072, 0.072]} />
      <ViroSphere radius={0.024} materials={["cyanGlass"]} animation={pulseAnimation} />
    </ViroNode>
    {quality !== 'performance' && <ViroNode animation={{ name: 'arcmaticFramePulse', run: true, loop: true }}>
      <ViroNode position={[0.28, 0, 0.13]}><ViroSphere radius={0.009} materials={["cyanGlass"]} /></ViroNode>
      <ViroNode position={[-0.28, 0, 0.13]}><ViroSphere radius={0.009} materials={["cyanGlass"]} /></ViroNode>
    </ViroNode>}
  </>;
}

function DatabaseDynamics({ quality }: { quality: RenderingQuality }) {
  const heights = quality === 'high' ? [-0.15, 0, 0.15] : quality === 'balanced' ? [-0.1, 0.1] : [0];
  return <>
    {heights.map((y, index) => <ViroNode key={y} position={[0, y, 0]} rotation={[90, 0, 0]} animation={{ name: index === 1 ? 'arcmaticOrbitFast' : 'arcmaticOrbitSlow', run: true, loop: true, delay: index * 310 }}>
      <Viro3DObject type="GLB" source={orbitRingModel} scale={[0.17, 0.17, 0.17]} />
      <ViroNode position={[0.16, 0, 0]}><ViroSphere radius={0.01} materials={["cyanGlass"]} /></ViroNode>
    </ViroNode>)}
    <ViroNode position={[0, 0, 0.1]} animation={pulseAnimation}><ViroSphere radius={0.026} materials={["cyanGlass"]} /></ViroNode>
  </>;
}

function MlEngineDynamics({ quality }: { quality: RenderingQuality }) {
  return <>
    <ViroNode position={[0, 0, 0.12]} animation={{ name: 'arcmaticCoreRotate', run: true, loop: true }}>
      <Viro3DObject type="GLB" source={orbitRingModel} scale={[0.12, 0.12, 0.12]} />
      <ViroSphere radius={0.026} materials={["cyanGlass"]} animation={pulseAnimation} />
    </ViroNode>
    {quality !== 'performance' && <ViroNode position={[0, 0, 0.12]} animation={orbitAnimation}>
      <OrbitRing radius={0.25} tilt={62} material="cyanGlass" thickness={0.006} />
    </ViroNode>}
  </>;
}

function InfrastructureDynamics({ node, quality }: { node: NodeKey; quality: RenderingQuality }) {
  if (node === 'application') return <ServerDynamics quality={quality} />;
  if (node === 'api') return <GatewayDynamics quality={quality} />;
  if (node === 'database') return <DatabaseDynamics quality={quality} />;
  return <MlEngineDynamics quality={quality} />;
}

function Infrastructure({ alertNode, selectedNode, attackType, attackEventId, demoMode, demoVisuals, statusGap, quality, onNodeSelect }: InfrastructureProps) {
  const animate = quality !== 'performance';
  return (
    <>
    <SecurityStateLegend hasThreat={alertNode !== null && !demoMode} demoVisuals={demoVisuals} gap={statusGap} quality={quality} />
    <ViroNode position={[0, -0.37, 0]}>
    <ViroNode scale={[0.42, 0.42, 0.42]} position={[0, 0, 0]}>
      {topologyNodes.map((node) => {
        const isAlert = alertNode === node.id;
        const isSelected = selectedNode === node.id;
        return (
          <ViroNode key={node.id} position={arNodePositions[node.id]} scale={isSelected ? [1.06, 1.06, 1.06] : [1, 1, 1]} onClick={() => onNodeSelect?.(node.id)}>
            <InfrastructureAsset node={node.id} onSelect={() => onNodeSelect?.(node.id)} active={isAlert && animate} impact={isAlert && demoMode && attackType?.toUpperCase().includes('DDOS') === true} />
            <InfrastructureDynamics node={node.id} quality={quality} />
            <ViroText text={node.title} position={[0, 0.53, 0.04]} scale={[0.15, 0.15, 0.15]} style={{ fontFamily: 'Arial', fontSize: 20, color: isAlert ? '#FF8A80' : '#EAF7FA', textAlign: 'center', fontWeight: 'bold' }} />
            <ViroText text={isAlert ? demoMode ? 'DEMO TARGET' : 'THREAT ALERT' : node.subtitle.toUpperCase()} position={[0, 0.39, 0.04]} scale={[0.09, 0.09, 0.09]} style={{ fontFamily: 'Arial', fontSize: 13, color: isAlert ? '#FF6258' : '#70B8CC', textAlign: 'center' }} />
            {isAlert && !demoMode && <ViroNode position={[0, 0.01, 0.04]} animation={animate ? threatAnimation : undefined}><Ring radius={0.34} z={0.05} material="alert" thickness={0.01} /><ViroText text="!" position={[0.3, 0.27, 0.06]} scale={[0.11, 0.11, 0.11]} style={{ fontFamily: 'Arial', fontSize: 20, color: '#FF6258', textAlign: 'center', fontWeight: 'bold' }} /></ViroNode>}
            {isAlert && <AttackVfx key={`${node.id}:${attackType ?? 'none'}:${demoMode ? attackEventId ?? 0 : 'event'}`} attackType={attackType} quality={quality} />}
          </ViroNode>
        );
      })}
      {topologyLinks.slice(0, quality === 'high' ? topologyLinks.length : 4).map((link, index) => {
        const [start, end] = topologyConnections[index];
        const ddosPath = alertNode === 'api' && attackType?.toUpperCase().includes('DDOS') && index === 0;
        const speed = 0.34 + (index % 3) * 0.05;
        return <React.Fragment key={index}>
          <ViroPolyline points={link} thickness={quality === 'high' ? 0.022 : 0.016} materials={[index % 2 ? 'blue' : 'cyan']} />
          <NetworkTraffic start={start} end={end} speed={speed} quality={quality} />
          {ddosPath && <>
            <ViroNode animation={networkBeamAnimation}><ViroPolyline points={link} thickness={0.022} materials={["threatRed"]} /></ViroNode>
            <NetworkTraffic start={start} end={end} color="#FF365F" speed={0.45} quality={quality} />
          </>}
        </React.Fragment>;
      })}
    </ViroNode>
    </ViroNode>
    </>
  );
}

export interface ARSceneProps {
  sceneNavigator?: {
    viroAppProps?: {
      alertNode?: NodeKey | null;
      selectedNode?: NodeKey | null;
      attackType?: string;
      attackEventId?: number;
      demoMode?: boolean;
      demoVisuals?: boolean;
      qualityProfile?: RenderingQuality;
      placementRequest?: number;
      worldAnchorActive?: boolean;
      onWorldAnchorState?: (state: 'placing' | 'anchored' | 'failed' | 'idle', message?: string) => void;
      onPlaced?: () => void;
      resetToken?: number;
      onPlaneStateChanged?: (detected: boolean) => void;
      onSessionError?: (message: string) => void;
      onNodeSelect?: (node: NodeKey) => void;
      onTrackingUpdated?: (state: ViroTrackingState, reason: ViroTrackingReason) => void;
      cameraMode?: 'follow' | 'world';
      visible?: boolean;
      onCameraPose?: (pose: { position: [number, number, number]; rotation: [number, number, number]; forward: [number, number, number] }) => void;
    };
  };
}

export type RenderingQuality = 'high' | 'balanced' | 'performance';

export default function ARScene(props: ARSceneProps = {}) {
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const statusGap = Math.min(0.22, Math.max(0.16, 0.34 * viewportWidth / viewportHeight));
  const previousResetToken = useRef(props.sceneNavigator?.viroAppProps?.resetToken ?? 0);
  const appProps = props.sceneNavigator?.viroAppProps;
  const quality = appProps?.qualityProfile ?? 'balanced';
  const sceneRef = useRef<ViroARScene | null>(null);
  const followNode = useRef<ViroNode>(null);
  const worldNode = useRef<ViroNode>(null);
  const anchorId = useRef<string | null>(null);
  const lastAnchorTransform = useRef(0);
  const handledPlacementRequest = useRef(0);
  const [worldPose, setWorldPose] = useState<{ position: [number, number, number]; rotation: [number, number, number] }>({ position: [0, 0, -1.1], rotation: [0, 0, 0] });
  const latestPose = useRef(worldPose);
  const previousMode = useRef(appProps?.cameraMode ?? 'follow');
  const lastPoseUpdate = useRef(0);
  const alertNode = appProps?.alertNode ?? null;
  const attackType = appProps?.attackType;
  const attackEventId = appProps?.attackEventId;
  const demoMode = appProps?.demoMode ?? false;
  const selectedNode = appProps?.selectedNode ?? null;
  const resetToken = appProps?.resetToken ?? 0;
  const placementRequest = appProps?.placementRequest ?? 0;

  useEffect(() => {
    if (previousResetToken.current === resetToken) return;
    previousResetToken.current = resetToken;
    setWorldPose(latestPose.current);
  }, [resetToken]);

  useEffect(() => {
    if (previousMode.current === 'follow' && appProps?.cameraMode === 'world') setWorldPose(latestPose.current);
    previousMode.current = appProps?.cameraMode ?? 'follow';
  }, [appProps?.cameraMode]);

  useEffect(() => {
    if (!placementRequest || placementRequest === handledPlacementRequest.current || appProps?.cameraMode !== 'world') return;
    handledPlacementRequest.current = placementRequest;
    let cancelled = false;
    appProps.onWorldAnchorState?.('placing');
    void (async () => {
      try {
        const scene = sceneRef.current;
        if (!scene) throw new Error('AR scene is not ready for a hit test.');
        const results = await scene.performARHitTestWithPoint(viewportWidth / 2, viewportHeight * 0.48) as ViroARHitTestResult[];
        const preference: ViroARHitTestResult['type'][] = ['ExistingPlaneUsingExtent', 'DepthPoint', 'FeaturePoint', 'EstimatedHorizontalPlane', 'ExistingPlane'];
        const hit = [...results].sort((a, b) => preference.indexOf(a.type) - preference.indexOf(b.type))[0];
        if (!hit) throw new Error('No stable AR feature at the reticle. Move toward a textured, well-lit area and try again.');
        const anchored = await scene.createAnchoredNode(hit);
        if (!anchored?.anchorId) throw new Error('ARCore did not return an anchor ID for that hit result.');
        if (cancelled) return;
        anchorId.current = anchored.anchorId;
        const transform = anchored.transform ?? hit.transform;
        const nextPose = { position: transform.position as [number, number, number], rotation: transform.rotation as [number, number, number] };
        latestPose.current = nextPose;
        setWorldPose(nextPose);
        appProps.onWorldAnchorState?.('anchored');
      } catch (error) {
        if (cancelled) return;
        appProps.onWorldAnchorState?.('failed', error instanceof Error ? error.message : 'ARCore could not place an anchor.');
      }
    })();
    return () => { cancelled = true; };
  }, [placementRequest, appProps?.cameraMode, appProps?.onWorldAnchorState, viewportWidth, viewportHeight]);

  const applyAnchorTransform = (anchor: ViroAnchor) => {
    if (anchor.anchorId !== anchorId.current || appProps?.cameraMode !== 'world' || appProps.visible === false) return;
    const now = Date.now();
    if (now - lastAnchorTransform.current < 33) return;
    lastAnchorTransform.current = now;
    worldNode.current?.setNativeProps({ position: anchor.position, rotation: anchor.rotation });
  };

  return (
    <ViroARScene
      ref={sceneRef}
      anchorDetectionTypes={[]}
      onCameraTransformUpdate={(pose) => {
        const now = Date.now();
        if (now - lastPoseUpdate.current < 33) return;
        lastPoseUpdate.current = now;
        const position = pose.position as [number, number, number];
        const forward = pose.forward as [number, number, number];
        const target: [number, number, number] = [position[0] + forward[0] * 1.2, position[1] + forward[1] * 1.2, position[2] + forward[2] * 1.2];
        latestPose.current = { position: target, rotation: pose.rotation as [number, number, number] };
        if (appProps?.cameraMode === 'follow') followNode.current?.setNativeProps({ position: target, rotation: pose.rotation });
        appProps?.onCameraPose?.({ position, rotation: pose.rotation as [number, number, number], forward });
      }}
      onTrackingUpdated={appProps?.onTrackingUpdated}
      onAnchorFound={applyAnchorTransform}
      onAnchorUpdated={applyAnchorTransform}
      onAnchorRemoved={(anchor) => {
        if (!anchor || anchor.anchorId !== anchorId.current) return;
        anchorId.current = null;
        appProps?.onWorldAnchorState?.('failed', 'ARCore removed the world anchor. Reposition in a well-lit area.');
      }}
      onError={(event) => appProps?.onSessionError?.(event.nativeEvent.error?.message ?? 'Viro reported an AR session error.')}
    >
      <ViroAmbientLight color="#B9E7F2" intensity={140} />
      <ViroDirectionalLight color="#82DDF1" direction={[-0.3, -1, -0.4]} intensity={300} />
      {(appProps?.visible ?? true) && appProps?.cameraMode !== 'world' && <ViroNode ref={followNode} position={[0, 0, -1.1]}>
        <Infrastructure alertNode={alertNode} selectedNode={selectedNode} attackType={attackType} attackEventId={attackEventId} demoMode={demoMode} demoVisuals={appProps?.demoVisuals ?? false} statusGap={statusGap} quality={quality} onNodeSelect={appProps?.onNodeSelect} />
      </ViroNode>}
      {(appProps?.visible ?? true) && appProps?.cameraMode === 'world' && appProps?.worldAnchorActive && <ViroNode ref={worldNode} position={worldPose.position} rotation={worldPose.rotation}>
        <Infrastructure alertNode={alertNode} selectedNode={selectedNode} attackType={attackType} attackEventId={attackEventId} demoMode={demoMode} demoVisuals={appProps?.demoVisuals ?? false} statusGap={statusGap} quality={quality} onNodeSelect={appProps?.onNodeSelect} />
      </ViroNode>}
    </ViroARScene>
  );
}
