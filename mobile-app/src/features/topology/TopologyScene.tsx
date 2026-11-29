import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { topologyNodes, type NodeKey } from './model';

interface Props {
  alertNode: NodeKey | null;
  onSelect: (node: NodeKey) => void;
}

export function TopologySceneView({ alertNode, onSelect }: Props) {
  const [turns, setTurns] = useState(0);

  // Rotation angle in degrees
  const angle = turns * 25;

  return (
    <View style={styles.scene}>
      {/* 3D Cyber Grid Background */}
      <View style={styles.gridOverlay}>
        <View style={styles.gridHorizon} />
        <View style={styles.gridCenterCircle} />
      </View>

      {/* Rotating 3D Topology Stage */}
      <View
        style={[
          styles.stage,
          {
            transform: [
              { perspective: 900 },
              { rotateX: '52deg' },
              { rotateZ: `${angle}deg` }
            ]
          }
        ]}
      >
        {/* Connecting Data Links */}
        <View style={[styles.connector, styles.linkTop]} />
        <View style={[styles.connector, styles.linkBottom]} />
        <View style={[styles.connector, styles.linkLeft]} />
        <View style={[styles.connector, styles.linkRight]} />
        <View style={[styles.connector, styles.linkCross]} />

        {/* Nodes */}
        {topologyNodes.map((node) => {
          const isAlert =
            alertNode === node.id || (alertNode === 'api' && node.id === 'application');

          // Position layout on the 2D plane inside the 3D rotated stage
          // node.position: application [-0.9, 0, -1.3], api [0.9, 0, -1.3], database [-0.9, 0, -2.8], ml [0.9, 0, -2.8]
          const isLeft = node.position[0] < 0;
          const isTop = node.position[2] > -2.0;

          return (
            <Pressable
              key={node.id}
              accessibilityLabel={`Select ${node.title}`}
              onPress={() => onSelect(node.id)}
              style={[
                styles.nodeCard,
                isLeft ? styles.nodeLeft : styles.nodeRight,
                isTop ? styles.nodeTop : styles.nodeBottom,
                isAlert ? styles.nodeAlert : styles.nodeNormal
              ]}
            >
              <View style={[styles.nodeHeader, isAlert ? styles.headerAlert : styles.headerNormal]}>
                <View style={[styles.nodeStatusDot, isAlert ? styles.dotAlert : styles.dotNormal]} />
                <Text style={styles.nodeRole} numberOfLines={1}>
                  {node.subtitle.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.nodeTitle} numberOfLines={1}>
                {node.title}
              </Text>
              {isAlert && <Text style={styles.threatBadge}>CRITICAL THREAT</Text>}
            </Pressable>
          );
        })}
      </View>

      {/* Controls Overlay */}
      <View style={styles.controls}>
        <Pressable
          accessibilityLabel="Rotate topology left"
          onPress={() => setTurns((v) => v - 1)}
          style={styles.control}
        >
          <Text style={styles.controlText}>↶</Text>
        </Pressable>
        <View style={styles.centerHint}>
          <Text style={styles.hint}>3D TOPOLOGY PREVIEW (NON-AR) · TAP NODE TO INSPECT</Text>
          <Text style={styles.subHint}>On-Screen Model · Rotation: {angle}°</Text>
        </View>
        <Pressable
          accessibilityLabel="Rotate topology right"
          onPress={() => setTurns((v) => v + 1)}
          style={styles.control}
        >
          <Text style={styles.controlText}>↷</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Reset topology camera"
          onPress={() => setTurns(0)}
          style={styles.reset}
        >
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    minHeight: 380,
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative'
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center'
  },
  gridHorizon: {
    position: 'absolute',
    top: '35%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#BAE6FD',
    opacity: 0.6
  },
  gridCenterCircle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: '#7DD3FC',
    borderStyle: 'dashed',
    opacity: 0.5
  },
  stage: {
    width: 270,
    height: 270,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center'
  },
  connector: {
    position: 'absolute',
    backgroundColor: '#38BDF8',
    opacity: 0.45
  },
  linkTop: {
    top: 55,
    left: 45,
    right: 45,
    height: 2
  },
  linkBottom: {
    bottom: 55,
    left: 45,
    right: 45,
    height: 2
  },
  linkLeft: {
    left: 55,
    top: 45,
    bottom: 45,
    width: 2
  },
  linkRight: {
    right: 55,
    top: 45,
    bottom: 45,
    width: 2
  },
  linkCross: {
    top: '50%',
    left: '50%',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#38BDF8',
    transform: [{ translateX: -3 }, { translateY: -3 }]
  },
  nodeCard: {
    position: 'absolute',
    width: 115,
    height: 76,
    borderRadius: 14,
    padding: 8,
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6
  },
  nodeLeft: { left: 5 },
  nodeRight: { right: 5 },
  nodeTop: { top: 15 },
  nodeBottom: { bottom: 15 },
  nodeNormal: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#BAE6FD'
  },
  nodeAlert: {
    backgroundColor: '#351214',
    borderWidth: 2,
    borderColor: '#EF4444'
  },
  nodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  headerNormal: {},
  headerAlert: {},
  nodeStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  dotNormal: { backgroundColor: '#26B6D1' },
  dotAlert: { backgroundColor: '#EF4444' },
  nodeRole: {
    color: '#64748B',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8
  },
  nodeTitle: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '700'
  },
  threatBadge: {
    color: '#F87171',
    fontSize: 7.5,
    fontWeight: '800',
    letterSpacing: 0.6
  },
  controls: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  control: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFFF2',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center'
  },
  controlText: {
    color: '#0284C7',
    fontSize: 20
  },
  centerHint: {
    alignItems: 'center'
  },
  hint: {
    color: '#334155',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.5
  },
  subHint: {
    color: '#64748B',
    fontSize: 8,
    marginTop: 2
  },
  reset: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFFF2',
    borderWidth: 1,
    borderColor: '#CBD5E1'
  },
  resetText: {
    color: '#334155',
    fontSize: 11,
    fontWeight: '600'
  }
});
