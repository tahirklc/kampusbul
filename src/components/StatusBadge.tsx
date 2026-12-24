import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RADIUS } from '../theme/theme';
import type { ItemStatus, ItemType } from '../types/item';

interface StatusBadgeProps {
  type: ItemType;
  status: ItemStatus;
  compact?: boolean;
}

export function StatusBadge({ type, status, compact = false }: StatusBadgeProps) {
  const { colors, isDark } = useTheme();
  const isResolved = status === 'resolved';
  const isLost = type === 'lost';

  const bgColor = isDark
    ? isResolved
      ? 'rgba(245, 158, 11, 0.92)'
      : isLost
        ? 'rgba(239, 68, 68, 0.92)'
        : 'rgba(16, 185, 129, 0.92)'
    : isResolved
      ? colors.resolvedSoft
      : isLost
        ? colors.lostSoft
        : colors.foundSoft;

  const textColor = isDark
    ? '#FFFFFF'
    : isResolved
      ? colors.resolvedText
      : isLost
        ? colors.lostText
        : colors.foundText;

  const iconName = isResolved
    ? 'checkmark-circle'
    : isLost
      ? 'alert-circle'
      : 'sparkles';

  const label = isResolved ? 'Teslim Edildi' : isLost ? 'Kayıp' : 'Bulunan';

  return (
    <View style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: bgColor }]}>
      <Ionicons name={iconName} size={compact ? 12 : 14} color={textColor} />
      <Text style={[styles.label, compact && styles.labelCompact, { color: textColor }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  badgeCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  labelCompact: {
    fontSize: 11,
  },
});
