import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import {
  isARSupportedOnDevice,
  ViroARSceneNavigator,
  ViroARTrackingReasonConstants,
  ViroTrackingStateConstants
} from '@reactvision/react-viro';
import type { ViroTrackingReason, ViroTrackingState } from '@reactvision/react-viro';
import type { Project } from '../../types/backend';
import type { NodeKey } from '../topology/model';
import { topologyNodes } from '../topology/model';
import ARScene, { type RenderingQuality } from './ARScene';
import { colors } from '../../ui/theme';

interface ARModeProps {
  alertNode: NodeKey | null;
  projectId: string | null;
  projectName: string | null;
  projects: Project[];
  projectLoadState: 'idle' | 'loading' | 'error' | 'ready';
  onSelectProject: (projectId: string) => void;
  threatDetails?: {
    attack_type?: string;
    severity?: string;
    confidence?: number;
  } | null;
  onExit: () => void;
  onOpenSecondary: (section: 'dashboard' | 'topology' | 'alerts') => void;
}

function targetNodeForAttack(attackType: string | undefined, fallback: NodeKey | null): NodeKey | null {
  const kind = (attackType ?? '').toUpperCase().replace(/[\s-]+/g, '_');
  if (kind.includes('SQL')) return 'database';
  if (kind.includes('COMMAND') || kind.includes('XSS') || kind.includes('CROSS_SITE') || kind.includes('PATH') || kind.includes('TRAVERS')) return 'application';
  if (kind.includes('DDOS')) return 'api';
  return fallback;
}

export default function ARMode({
  alertNode,
  projectId,
  projectName,
  projects,
  projectLoadState,
  onSelectProject,
  threatDetails,
  onExit,
  onOpenSecondary
}: ARModeProps) {
  const [state, setState] = useState<'checking' | 'ready' | 'native-unavailable' | 'unsupported' | 'denied' | 'session-error'>('checking');
  const [resetToken, setResetToken] = useState(0);
  const [placed, setPlaced] = useState(false);
  const [planeDetected, setPlaneDetected] = useState(false);
  const [planeDetectionUnavailable, setPlaneDetectionUnavailable] = useState(false);
  const [trackingStarted, setTrackingStarted] = useState(false);
  const [selectedNode, setSelectedNode] = useState<NodeKey | null>(null);
  const [trackingNotice, setTrackingNotice] = useState('');
  const [failureMessage, setFailureMessage] = useState('');
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [cameraMode, setCameraMode] = useState<'follow' | 'world'>('follow');
  const [worldAnchor, setWorldAnchor] = useState<{ status: 'idle' | 'placing' | 'anchored' | 'failed'; message?: string }>({ status: 'idle' });
  const [placementRequest, setPlacementRequest] = useState(0);
  const [sceneSessionKey, setSceneSessionKey] = useState(0);
  const [qualityProfile, setQualityProfile] = useState<RenderingQuality>('balanced');
  const [visible, setVisible] = useState(true);
  const [demoThreat, setDemoThreat] = useState<{ id: number; attack_type: 'DDOS'; severity: 'DEMO'; confidence?: never } | null>(null);
  const demoThreatRef = React.useRef<typeof demoThreat>(null);
  const demoTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoIdRef = React.useRef(0);
  const effectTargetNode = targetNodeForAttack(threatDetails?.attack_type ?? demoThreat?.attack_type, alertNode);

  const stopDemo = useCallback(() => {
    if (demoTimeoutRef.current) clearTimeout(demoTimeoutRef.current);
    demoTimeoutRef.current = null;
    demoThreatRef.current = null;
    setDemoThreat(null);
  }, []);

  const toggleDemo = useCallback(() => {
    if (demoThreatRef.current) {
      stopDemo();
      return;
    }
    if (threatDetails) return;
    const event = { id: ++demoIdRef.current, attack_type: 'DDOS' as const, severity: 'DEMO' as const };
    demoThreatRef.current = event;
    setDemoThreat(event);
    demoTimeoutRef.current = setTimeout(() => {
      if (demoThreatRef.current?.id !== event.id) return;
      demoThreatRef.current = null;
      demoTimeoutRef.current = null;
      setDemoThreat(null);
    }, 3200);
  }, [stopDemo, threatDetails]);

  useEffect(() => () => {
    if (demoTimeoutRef.current) clearTimeout(demoTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (threatDetails && demoThreatRef.current) stopDemo();
  }, [threatDetails, stopDemo]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (Platform.OS !== 'android' || !NativeModules.VRTARSceneNavigatorModule) {
          if (alive) setState('native-unavailable');
          return;
        }

        if (Platform.OS === 'android') {
          const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
            title: 'Camera Access for Augmented Reality',
            message: 'ARCMATIC requires camera access to track your physical surroundings and anchor infrastructure onto real surfaces.',
            buttonPositive: 'Continue',
            buttonNegative: 'Cancel'
          });
          if (result !== PermissionsAndroid.RESULTS.GRANTED) {
            if (alive) setState('denied');
            return;
          }
        }

        if (!alive) return;
        const support = await isARSupportedOnDevice();
        if (alive) {
          if (support?.isARSupported) {
            setState('ready');
          } else {
            setState('unsupported');
          }
        }
      } catch (error) {
        if (!alive) return;
        const message = error instanceof Error ? error.message : String(error);
        if (/unsupported|not supported/i.test(message)) {
          setState('unsupported');
        } else {
          setFailureMessage(message);
          setState('session-error');
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (state !== 'ready' || trackingStarted) return;
    const timeout = setTimeout(() => {
      setFailureMessage('AR session initialization failed: Viro did not report an AR tracking state after 20 seconds.');
      setState('session-error');
    }, 20_000);
    return () => clearTimeout(timeout);
  }, [state, trackingStarted]);

  useEffect(() => {
    if (state !== 'ready' || !trackingStarted || planeDetected) return;
    const timeout = setTimeout(() => setPlaneDetectionUnavailable(true), 30_000);
    return () => clearTimeout(timeout);
  }, [state, trackingStarted, planeDetected, resetToken]);

  const handlePlaced = useCallback(() => setPlaced(true), []);
  const handlePlaneStateChanged = useCallback((detected: boolean) => {
    setPlaneDetected((current) => current === detected ? current : detected);
    if (detected) setPlaneDetectionUnavailable(false);
  }, []);
  const handleSessionError = useCallback((message: string) => {
    setFailureMessage(message);
    setState('session-error');
  }, []);
  const handleNodeSelect = useCallback((nodeKey: NodeKey) => setSelectedNode(nodeKey), []);
  const handleWorldAnchorState = useCallback((status: 'placing' | 'anchored' | 'failed' | 'idle', message?: string) => {
    setWorldAnchor((current) => current.status === status && current.message === message ? current : { status, message });
  }, []);
  const handleTrackingUpdated = useCallback((trackingState: ViroTrackingState, reason: ViroTrackingReason) => {
    if (trackingState !== ViroTrackingStateConstants.TRACKING_UNAVAILABLE) {
      setTrackingStarted(true);
    }
    if (trackingState === ViroTrackingStateConstants.TRACKING_NORMAL) {
      setTrackingNotice('');
      return;
    }
    const notice = reason === ViroARTrackingReasonConstants.TRACKING_REASON_INSUFFICIENT_FEATURES
      ? 'TRACKING LIMITED · ARCore sees too few visual features. Aim at a textured, well-lit area.'
      : reason === ViroARTrackingReasonConstants.TRACKING_REASON_EXCESSIVE_MOTION
      ? 'TRACKING LIMITED · ARCore reports excessive motion. Move the phone more slowly.'
      : trackingState === ViroTrackingStateConstants.TRACKING_LIMITED
      ? 'TRACKING LIMITED · ARCore has limited visual tracking. Hold steady and improve lighting.'
      : 'TRACKING UNAVAILABLE · ARCore is relocalizing. Hold the phone steady.';
    setTrackingNotice((current) => current === notice ? current : notice);
  }, []);

  const viroAppProps = useMemo(() => ({
    alertNode: effectTargetNode,
    demoVisuals: !projectId,
    qualityProfile,
    placementRequest,
    worldAnchorActive: worldAnchor.status === 'anchored',
    onWorldAnchorState: handleWorldAnchorState,
    selectedNode,
    attackType: threatDetails?.attack_type ?? demoThreat?.attack_type,
    attackEventId: demoThreat?.id,
    demoMode: Boolean(demoThreat && !threatDetails),
    cameraMode,
    visible,
    resetToken,
    onPlaced: handlePlaced,
    onPlaneStateChanged: handlePlaneStateChanged,
    onSessionError: handleSessionError,
    onNodeSelect: handleNodeSelect,
    onTrackingUpdated: handleTrackingUpdated
  }), [alertNode, projectId, qualityProfile, placementRequest, worldAnchor.status, handleWorldAnchorState, selectedNode, resetToken, handlePlaced, handlePlaneStateChanged, handleSessionError, handleNodeSelect, handleTrackingUpdated, cameraMode, visible, demoThreat, threatDetails]);

  // Selected node info lookup
  const selectedNodeData = selectedNode
    ? topologyNodes.find((n) => n.id === selectedNode)
    : null;

  const isSelectedNodeAlert =
    selectedNode &&
    (effectTargetNode === selectedNode || (effectTargetNode === 'api' && selectedNode === 'application'));

  if (state !== 'ready') {
    return (
      <View style={styles.fallback}>
        <Text style={styles.splashBrand}>ARCMATIC</Text>
        <Text style={styles.eyebrow}>ARCORE SESSION STATUS</Text>
        <Text style={styles.title}>
          {state === 'checking'
            ? 'Preparing ARCMATIC…'
            : state === 'native-unavailable'
            ? 'Native AR module unavailable'
            : state === 'unsupported'
            ? 'ARCore unsupported'
            : state === 'denied'
            ? 'Camera permission denied'
            : 'AR session initialization failed'}
        </Text>
        <Text style={styles.body}>
          {state === 'checking'
            ? 'Checking camera access and preparing the ARCore scene…'
            : state === 'native-unavailable'
            ? 'Native AR module unavailable: VRTARSceneNavigatorModule is missing from this installed Android build. Build and install the development APK with the Viro AR plugin.'
            : state === 'unsupported'
            ? 'ARCore unsupported: this device is not ARCore certified, or Google Play Services for AR is missing or disabled.'
            : state === 'denied'
            ? 'Camera permission denied: allow camera access for ARCMATIC in Android app settings, then reopen AR.'
            : `AR session initialization failed${failureMessage ? `: ${failureMessage}` : '.'}`}
        </Text>
        {state === 'checking' && <ActivityIndicator color={colors.cyan} style={{ marginTop: 24 }} />}
        <Pressable onPress={onExit} style={[styles.action, { alignSelf: 'flex-start', marginTop: 28 }]}>
          <Text style={styles.actionText}>Exit AR</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Real-world ARCore Camera View */}
      <ViroARSceneNavigator
        key={sceneSessionKey}
        autofocus
        initialScene={{ scene: ARScene }}
        frontCameraEnabled={false}
        pbrEnabled
        hdrEnabled={false}
        bloomEnabled={false}
        shadowsEnabled={false}
        multisamplingEnabled={qualityProfile === 'high'}
        viroAppProps={viroAppProps}
        style={StyleSheet.absoluteFill}
      />

      {/* AR Heads-Up Display (HUD) */}
      <View style={styles.hud} pointerEvents="box-none">
        {/* Top Info & Tracking Guidance */}
        <View style={styles.topInfo} pointerEvents="box-none">
          <View style={styles.headerRow}>
            <View style={styles.brandLockup}>
              <View style={styles.brandMark}><Text style={styles.brandMarkText}>A</Text></View>
              <Text style={styles.brandName}>ARCMATIC</Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose project"
                onPress={() => {
                  setShowSettings(false);
                  setShowProjectPicker((open) => !open);
                }}
                style={styles.projectButton}
              >
                <Text style={styles.projectButtonLabel} numberOfLines={1}>{projectName ?? 'No project selected'}</Text>
                <Text style={styles.projectChevron}>⌄</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="AR settings and navigation"
                onPress={() => {
                  setShowProjectPicker(false);
                  setShowSettings((open) => !open);
                }}
                style={styles.iconButton}
              >
                <Text style={styles.iconButtonText}>⚙</Text>
              </Pressable>
            </View>
          </View>

          {showProjectPicker && (
            <View style={[styles.menuPanel, styles.projectPicker]}>
              <Text style={styles.menuHeading}>SELECT PROJECT</Text>
              {projectLoadState === 'loading' && <Text style={styles.menuMessage}>Loading authorized projects…</Text>}
              {projectLoadState === 'error' && <Text style={styles.menuMessage}>Project access is unavailable. AR can still be used without a project.</Text>}
              {projectLoadState === 'ready' && projects.length === 0 && <Text style={styles.menuMessage}>No projects are available. AR can still be used without a selected project.</Text>}
              <ScrollView style={styles.projectList} keyboardShouldPersistTaps="handled">
                {projects.map((project) => (
                  <Pressable
                    key={project.projectId}
                    accessibilityRole="button"
                    onPress={() => {
                      onSelectProject(project.projectId);
                      setShowProjectPicker(false);
                    }}
                    style={[styles.menuItem, project.projectId === projectId && styles.menuItemActive]}
                  >
                    <Text style={styles.menuItemText} numberOfLines={1}>{project.appName}</Text>
                    {project.projectId === projectId && <Text style={styles.menuSelected}>SELECTED</Text>}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {showSettings && (
            <View style={[styles.menuPanel, styles.settingsPanel]}>
              <Text style={styles.menuHeading}>ARCMATIC MENU</Text>
              <Text style={styles.menuMessage}>Tracking {trackingStarted ? 'active' : 'initializing'} · floating mode · no surface required</Text>
              <Text style={styles.menuHeading}>RENDER QUALITY</Text>
              {([
                ['high', 'High · full detail'],
                ['balanced', 'Balanced · recommended'],
                ['performance', 'Performance · minimal effects']
              ] as const).map(([profile, label]) => (
                <Pressable
                  key={profile}
                  accessibilityRole="button"
                  accessibilityLabel={`Set render quality to ${profile}`}
                  onPress={() => setQualityProfile(profile)}
                  style={[styles.menuItem, qualityProfile === profile && styles.menuItemActive]}
                >
                  <Text style={styles.menuItemText}>{label}</Text>
                  {qualityProfile === profile && <Text style={styles.menuSelected}>ACTIVE</Text>}
                </Pressable>
              ))}
              {([
                ['dashboard', 'Security overview'],
                ['alerts', 'Threat history'],
                ['topology', 'Logical topology']
              ] as const).map(([target, label]) => (
                <Pressable key={target} onPress={() => onOpenSecondary(target)} style={styles.menuItem}>
                  <Text style={styles.menuItemText}>{label}</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => { setShowSettings(false); void Linking.openSettings(); }} style={styles.menuItem}>
                <Text style={styles.menuItemText}>Android app settings</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.statusRow}>
            <View style={styles.trackingBadge}>
              <View style={[styles.statusDot, { backgroundColor: trackingNotice ? colors.amber : trackingStarted ? colors.green : colors.amber }]} />
              <Text style={styles.statusText}>{trackingNotice ? 'TRACKING LIMITED' : trackingStarted ? 'ARCORE TRACKING' : 'INITIALIZING ARCORE'}</Text>
            </View>
            <Text style={[styles.planeStatus, styles.planeStatusActive]}>{cameraMode === 'follow' ? 'CAMERA FOLLOW' : worldAnchor.status === 'anchored' ? 'ARCORE WORLD ANCHOR' : worldAnchor.status === 'placing' ? 'PLACING ANCHOR' : 'AIM · PLACE'}</Text>
          </View>

          {(threatDetails ?? demoThreat) && (
            <View style={styles.threatBanner}>
              <View style={styles.threatBannerDot} />
              <View style={styles.threatBannerCopy}>
              <Text style={styles.threatBannerTitle}>{demoThreat && !threatDetails ? 'DEMO MODE · SAMPLE EFFECT' : 'THREAT ALERT'} · {(threatDetails ?? demoThreat)?.severity ?? 'SEVERITY UNKNOWN'}</Text>
              <Text style={styles.threatBannerText} numberOfLines={1}>{(threatDetails ?? demoThreat)?.attack_type ?? 'Detected attack'}{effectTargetNode ? ` · ${effectTargetNode.toUpperCase()}` : ''}</Text>
              </View>
              {(threatDetails ?? demoThreat)?.confidence !== undefined && <Text style={styles.threatConfidence}>{Math.round((threatDetails ?? demoThreat)!.confidence! * 100)}%</Text>}
            </View>
          )}

          {selectedNodeData && (
            <View style={styles.selectedNodePill}>
              <View style={[styles.nodeDot, { backgroundColor: isSelectedNodeAlert ? colors.red : colors.cyan }]} />
              <Text style={styles.selectedNodeTitle}>{selectedNodeData.title}</Text>
              <Text style={styles.selectedNodeRole}>{selectedNodeData.subtitle.toUpperCase()}</Text>
            </View>
          )}
        </View>

        {cameraMode === 'world' && <>
          <View pointerEvents="none" style={styles.placementReticle}><View style={styles.reticleCenter} /></View>
          {worldAnchor.message && <Text style={styles.anchorMessage}>{worldAnchor.message}</Text>}
        </>}

        {/* Bottom Control Actions */}
        <View style={styles.controls} pointerEvents="box-none">
          <DockButton label={cameraMode === 'follow' ? 'Follow' : 'World'} icon={cameraMode === 'follow' ? '◎' : '◇'} onPress={() => {
            setCameraMode((mode) => mode === 'follow' ? 'world' : 'follow');
            if (cameraMode === 'follow') handleWorldAnchorState('idle');
          }} />
          {cameraMode === 'world' && worldAnchor.status !== 'anchored' && <DockButton label={worldAnchor.status === 'placing' ? 'Placing' : 'Place'} icon="⌖" onPress={() => {
            if (worldAnchor.status !== 'placing') {
              handleWorldAnchorState('placing');
              setPlacementRequest((request) => request + 1);
            }
          }} />}
          <DockButton label={visible ? 'Hide' : 'Show'} icon={visible ? '◉' : '○'} onPress={() => setVisible((value) => !value)} />
          <DockButton label={demoThreat ? 'Stop demo' : 'Demo'} icon={demoThreat ? '■' : '⚡'} onPress={toggleDemo} />
          <DockButton label="Reset" icon="↺" onPress={() => {
            setPlaced(false);
            setSelectedNode(null);
            stopDemo();
            setPlacementRequest(0);
            handleWorldAnchorState('idle');
            setTrackingStarted(false);
            setTrackingNotice('');
            setSceneSessionKey((key) => key + 1);
            setResetToken((token) => token + 1);
          }} />
          <DockButton label="Exit" icon="×" danger onPress={onExit} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000'
  },
  fallback: {
    flex: 1,
    padding: 24,
    backgroundColor: colors.bg,
    justifyContent: 'center'
  },
  splashBrand: { color: colors.text, fontSize: 13, fontWeight: '900', letterSpacing: 3, marginBottom: 30 },
  eyebrow: {
    color: colors.cyan,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
    marginBottom: 12
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 10
  },
  body: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 22
  },
  hud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 38,
    paddingHorizontal: 10,
    paddingBottom: 14,
    justifyContent: 'space-between'
  },
  topInfo: {
    alignItems: 'stretch',
    gap: 7
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFFE8', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', paddingVertical: 7, paddingHorizontal: 9 },
  brandMark: { width: 27, height: 27, borderRadius: 7, backgroundColor: '#E0F2FE', borderColor: '#BAE6FD', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.cyan, fontWeight: '900', fontSize: 14 },
  brandName: { color: colors.text, fontSize: 11, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  projectButton: { height: 42, maxWidth: 170, minWidth: 108, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFFE8' },
  projectButtonLabel: { color: colors.text, fontSize: 11, fontWeight: '700', flexShrink: 1 },
  projectChevron: { color: colors.cyan, fontSize: 15, fontWeight: '900' },
  iconButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFFE8' },
  iconButtonText: { color: colors.text, fontSize: 18 },
  menuPanel: { backgroundColor: '#FFFFFFF5', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 10, maxHeight: 270 },
  projectPicker: { alignSelf: 'flex-end', width: 245 },
  settingsPanel: { alignSelf: 'flex-end', width: 235, maxHeight: 420 },
  menuHeading: { color: colors.cyan, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 7 },
  menuMessage: { color: colors.muted, fontSize: 11, lineHeight: 16, paddingHorizontal: 8, paddingVertical: 6 },
  projectList: { maxHeight: 220 },
  menuItem: { minHeight: 42, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingHorizontal: 9, borderRadius: 9 },
  menuItemActive: { backgroundColor: '#F0F9FF' },
  menuItemText: { color: colors.text, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  menuSelected: { color: colors.cyan, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 5 },
  trackingBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { color: colors.text, fontSize: 9, fontWeight: '700' },
  planeStatus: { color: colors.muted, fontSize: 9, fontWeight: '700' },
  planeStatusActive: { color: colors.cyan },
  hintBox: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFFE8',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    maxWidth: '100%'
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4
  },
  hint: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1
  },
  nodeDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  threatBanner: { alignSelf: 'center', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: '#943D3D', backgroundColor: '#2A1111E8' },
  threatBannerDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.red },
  threatBannerCopy: { flexShrink: 1, gap: 2 },
  threatBannerTitle: { color: '#FF9A9A', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  threatBannerText: { color: '#FFF2F2', fontSize: 11, fontWeight: '700' },
  threatConfidence: { color: '#FFD5D5', fontSize: 11, fontWeight: '800' },
  selectedNodePill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 9, borderWidth: 1, borderColor: '#BAE6FD', backgroundColor: '#FFFFFFE8' },
  selectedNodeTitle: { color: colors.text, fontSize: 10, fontWeight: '700' },
  selectedNodeRole: { color: colors.cyan, fontSize: 8, fontWeight: '800', letterSpacing: 0.7 },
  placementReticle: { position: 'absolute', top: '48%', alignSelf: 'center', width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: '#65E6DD99', alignItems: 'center', justifyContent: 'center' },
  anchorMessage: { position: 'absolute', top: '54%', alignSelf: 'center', maxWidth: '88%', color: '#FFE2A7', backgroundColor: '#07131ED9', borderColor: '#735B32', borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, fontSize: 10, textAlign: 'center' },
  reticleCenter: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#74FFF3' },
  controls: { flexDirection: 'row', gap: 6, justifyContent: 'space-between', padding: 7, borderRadius: 14, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFFE8' },
  dockButton: { flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 2, borderRadius: 9, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: '#F0F9FF' },
  dockIcon: { color: colors.cyan, fontSize: 17, fontWeight: '800', lineHeight: 20 },
  dockLabel: { color: colors.text, fontSize: 9, fontWeight: '700', includeFontPadding: false },
  action: {
    backgroundColor: '#0B1D2AF0',
    borderWidth: 1,
    borderColor: '#315367',
    minHeight: 46,
    borderRadius: 13,
    flex: 1,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center'
  },
  actionText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13
  },
  actionExit: {
    backgroundColor: '#1E1515E8',
    borderColor: '#602B2B'
  },
  actionExitText: {
    color: '#FFA5A5'
  }
});

function DockButton({ label, icon, onPress, danger = false }: { label: string; icon: string; onPress: () => void; danger?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.dockButton, danger && styles.actionExit]}>
    <Text style={[styles.dockIcon, danger && styles.actionExitText]}>{icon}</Text>
    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.dockLabel, danger && styles.actionExitText]}>{label}</Text>
  </Pressable>;
}
