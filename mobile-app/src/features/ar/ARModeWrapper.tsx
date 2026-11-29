import React, { useState, useEffect } from 'react';
import { NativeModules, Platform, View, Text, Pressable, StyleSheet } from 'react-native';
import type { NodeKey } from '../topology/model';
import type { Project } from '../../types/backend';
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

let CachedARMode: React.ComponentType<ARModeProps> | null = null;
let loadAttempted = false;
let loadFailure = '';

function loadARModeComponent(): React.ComponentType<ARModeProps> | null {
  if (loadAttempted) return CachedARMode;
  loadAttempted = true;
  try {
    CachedARMode = require('./ARMode').default;
    if (Platform.OS === 'android' && !NativeModules.VRTARSceneNavigatorModule) {
      loadFailure = 'Native AR module unavailable: VRTARSceneNavigatorModule is not registered in this Android build. Install a development APK built with the Viro AR plugin.';
      CachedARMode = null;
    }
  } catch (err) {
    loadFailure = `Native AR module unavailable: ${err instanceof Error ? err.message : String(err)}`;
    CachedARMode = null;
  }
  return CachedARMode;
}

export default function ARModeWrapper(props: ARModeProps) {
  const [Component, setComponent] = useState<React.ComponentType<ARModeProps> | null>(() => loadARModeComponent());

  useEffect(() => {
    if (!Component) {
      const comp = loadARModeComponent();
      if (comp) setComponent(() => comp);
    }
  }, [Component]);

  if (!Component) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.eyebrow}>ARCORE SESSION STATUS</Text>
        <Text style={styles.title}>Native AR module unavailable</Text>
        <Text style={styles.body}>
          {loadFailure || 'VRTARSceneNavigatorModule is not available in this Android build.'}
        </Text>
        <Pressable onPress={props.onExit} style={[styles.action, { alignSelf: 'flex-start', marginTop: 28 }]}>
          <Text style={styles.actionText}>← Back to 3D Topology View</Text>
        </Pressable>
      </View>
    );
  }

  return <Component {...props} />;
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    padding: 24
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.cyan,
    letterSpacing: 2,
    marginBottom: 8
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 12
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.muted,
    marginBottom: 8
  },
  action: {
    backgroundColor: colors.cyan,
    borderColor: colors.cyan,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13
  }
});
