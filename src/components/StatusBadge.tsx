import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { RADIUS } from '../theme/theme';
import type { ItemStatus, ItemType } from '../types/item';

interface StatusBadgeProps {
  type: ItemType;
  status: ItemStatus;
  compact?: boolean;
  onImage?: boolean;
}

export function StatusBadge({
  type,
  status,
  compact = false,
  onImage = false,
}: StatusBadgeProps) {
  const { colors } = useTheme();
  const isResolved = status === 'resolved';
  const isLost = type === 'lost';

  const dotColor = isResolved
    ? colors.resolved
    : isLost
      ? colors.lost
      : colors.found;

  const label = isResolved ? 'Teslim' : isLost ? 'Kayıp' : 'Bulunan';

  if (onImage) {
    return (
      <View style={styles.imagePill}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <Text style={styles.imagePillText}>{label}</Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.inlineBadge,
        compact && styles.inlineBadgeCompact,
        { backgroundColor: colors.surfaceMuted },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text
        style={[
          styles.inlineLabel,
          compact && styles.inlineLabelCompact,
          { color: colors.text },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  imagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  imagePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  inlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  inlineBadgeCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  inlineLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  inlineLabelCompact: {
    fontSize: 11,
  },
});
