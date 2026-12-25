import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING } from '../theme/theme';
import type { LostFoundItem } from '../types/item';
import { formatRelativeDate, getCategoryIcon } from '../utils/formatters';
import { formatDistance } from '../utils/geo';
import { StatusBadge } from './StatusBadge';

interface ItemCardProps {
  item: LostFoundItem;
  onPress: () => void;
  isMine?: boolean;
  saved?: boolean;
  onToggleSave?: () => void;
  distanceMeters?: number | null;
  variant?: 'grid' | 'list';
}

export function ItemCard({
  item,
  onPress,
  isMine = false,
  saved = false,
  onToggleSave,
  distanceMeters = null,
  variant = 'grid',
}: ItemCardProps) {
  const { colors } = useTheme();
  const distanceLabel = formatDistance(distanceMeters);
  const relDate = formatRelativeDate(item.created_at);

  if (variant === 'list') {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.listRow,
          { borderBottomColor: colors.borderLight },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.listThumb, { backgroundColor: colors.surface }]}>
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.fullImg} resizeMode="cover" />
          ) : (
            <View style={styles.emptyMedia}>
              <Ionicons name={getCategoryIcon(item.category)} size={24} color={colors.textMuted} />
            </View>
          )}
        </View>

        <View style={styles.listContent}>
          <View style={styles.listTopLine}>
            <StatusBadge type={item.type} status={item.status} compact />
            {item.is_urgent && item.status === 'open' ? (
              <Text style={[styles.urgentInline, { color: colors.lost }]}>• Acil</Text>
            ) : null}
            <Text style={[styles.listTime, { color: colors.textMuted }]}>{relDate}</Text>
          </View>

          <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={1}>
            {item.title}
          </Text>

          <Text style={[styles.listSub, { color: colors.textSecondary }]} numberOfLines={1}>
            {distanceLabel ? `${distanceLabel} · ` : ''}
            {item.location_name}
          </Text>

          <View style={styles.listBottomLine}>
            <Text style={[styles.listMeta, { color: colors.textMuted }]} numberOfLines={1}>
              {item.category}
              {isMine ? ' · Senin ilanın' : ` · ${item.owner_name}`}
            </Text>
            {item.reward_note ? (
              <Ionicons name="gift-outline" size={13} color={colors.textSecondary} />
            ) : null}
          </View>
        </View>

        {onToggleSave ? (
          <Pressable
            style={styles.listHeart}
            onPress={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            hitSlop={10}
          >
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={20}
              color={saved ? colors.lost : colors.textMuted}
            />
          </Pressable>
        ) : null}
      </Pressable>
    );
  }

  // Editorial 2-column marketplace tile (Dolap / Vinted / Pinterest style)
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.gridCard, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.gridMedia,
          { backgroundColor: colors.surface, borderColor: colors.borderLight },
        ]}
      >
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.fullImg} resizeMode="cover" />
        ) : (
          <View style={styles.emptyMedia}>
            <Ionicons name={getCategoryIcon(item.category)} size={30} color={colors.textMuted} />
            <Text style={[styles.emptyMediaText, { color: colors.textMuted }]}>
              {item.category}
            </Text>
          </View>
        )}

        {/* Minimal top-left status tag */}
        <View style={styles.gridTopLeft}>
          <StatusBadge type={item.type} status={item.status} onImage />
        </View>

        {/* Minimal top-right save icon */}
        {onToggleSave ? (
          <Pressable
            style={[styles.heartChip, saved && styles.heartChipActive]}
            onPress={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            hitSlop={8}
          >
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={15}
              color={saved ? '#E11D48' : '#FFFFFF'}
            />
          </Pressable>
        ) : null}

        {/* Subtle bottom-left distance or urgent tag (max 1 item, never cluttered) */}
        {item.is_urgent && item.status === 'open' ? (
          <View style={[styles.bottomTag, { backgroundColor: colors.lost }]}>
            <Text style={styles.bottomTagText}>ACİL</Text>
          </View>
        ) : distanceLabel ? (
          <View style={styles.bottomTagDark}>
            <Ionicons name="navigate" size={10} color="#FFFFFF" />
            <Text style={styles.bottomTagText}>{distanceLabel}</Text>
          </View>
        ) : null}
      </View>

      {/* Clean typography under the photo (no card border box) */}
      <View style={styles.gridInfo}>
        <Text style={[styles.gridTitle, { color: colors.text }]} numberOfLines={1}>
          {item.title}
        </Text>

        <Text style={[styles.gridLocation, { color: colors.textSecondary }]} numberOfLines={1}>
          {item.location_name}
        </Text>

        <View style={styles.gridFootRow}>
          <Text style={[styles.gridMeta, { color: colors.textMuted }]} numberOfLines={1}>
            {relDate}
            {isMine ? ' · İlanım' : ''}
          </Text>
          {item.reward_note ? (
            <View style={[styles.tinyReward, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="gift-outline" size={10} color={colors.textSecondary} />
              <Text style={[styles.tinyRewardText, { color: colors.textSecondary }]}>Ödül</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.78,
  },
  // 2-Column Editorial Grid
  gridCard: {
    flex: 1,
    marginBottom: SPACING.xl,
  },
  gridMedia: {
    width: '100%',
    aspectRatio: 0.88,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  emptyMedia: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyMediaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  gridTopLeft: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  heartChip: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(10, 10, 12, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartChipActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  bottomTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
  },
  bottomTagDark: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
  },
  bottomTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  gridInfo: {
    paddingTop: 8,
    paddingHorizontal: 2,
    gap: 2,
  },
  gridTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  gridLocation: {
    fontSize: 12,
    fontWeight: '400',
  },
  gridFootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 4,
  },
  gridMeta: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  tinyReward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  tinyRewardText: {
    fontSize: 10,
    fontWeight: '600',
  },

  // Clean Hairline List Row (like Papara / Airbnb list)
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 14,
  },
  listThumb: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  listContent: {
    flex: 1,
    gap: 4,
  },
  listTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  urgentInline: {
    fontSize: 11,
    fontWeight: '700',
  },
  listTime: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 'auto',
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  listSub: {
    fontSize: 13,
  },
  listBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  listMeta: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  listHeart: {
    paddingLeft: 4,
  },
});
