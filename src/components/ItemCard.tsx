import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING } from '../theme/theme';
import type { LostFoundItem } from '../types/item';
import { formatRelativeDate, getCategoryIcon, getInitials } from '../utils/formatters';
import { formatDistance } from '../utils/geo';
import { StatusBadge } from './StatusBadge';

interface ItemCardProps {
  item: LostFoundItem;
  onPress: () => void;
  isMine?: boolean;
  saved?: boolean;
  onToggleSave?: () => void;
  distanceMeters?: number | null;
}

export function ItemCard({
  item,
  onPress,
  isMine = false,
  saved = false,
  onToggleSave,
  distanceMeters = null,
}: ItemCardProps) {
  const { colors, gradients, isDark } = useTheme();
  const hasCoords = item.latitude != null && item.longitude != null;
  const distanceLabel = formatDistance(distanceMeters);

  const placeholderGradient =
    item.status === 'resolved'
      ? gradients.resolvedCard
      : item.type === 'lost'
        ? gradients.lostCard
        : gradients.foundCard;

  const placeholderTint =
    item.status === 'resolved'
      ? colors.resolvedText
      : item.type === 'lost'
        ? colors.lostText
        : colors.foundText;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: item.is_urgent && item.status === 'open' ? colors.lost : colors.border,
          shadowColor: colors.shadow,
        },
        pressed && styles.cardPressed,
      ]}
    >
      {/* Üst Görsel / Kapak Alanı */}
      <View style={[styles.coverWrap, { backgroundColor: colors.surfaceMuted }]}>
        {item.image_url ? (
          <>
            <Image source={{ uri: item.image_url }} style={styles.coverImage} resizeMode="cover" />
            <LinearGradient
              colors={['rgba(15,23,42,0.34)', 'transparent', 'rgba(15,23,42,0.52)']}
              style={StyleSheet.absoluteFill}
            />
          </>
        ) : (
          <LinearGradient
            colors={placeholderGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.placeholderCover}
          >
            <View
              style={[
                styles.placeholderIconCircle,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.82)' },
              ]}
            >
              <Ionicons name={getCategoryIcon(item.category)} size={34} color={placeholderTint} />
            </View>
          </LinearGradient>
        )}

        {/* Üst Overlay Rozetler */}
        <View style={styles.coverTopRow}>
          <View style={styles.coverTopLeft}>
            <StatusBadge type={item.type} status={item.status} />
            {item.is_urgent && item.status === 'open' ? (
              <View style={styles.urgentBadge}>
                <Ionicons name="flash" size={11} color="#FFFFFF" />
                <Text style={styles.urgentBadgeText}>ACİL</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.coverTopRight}>
            {isMine ? (
              <View style={[styles.mineOverlayPill, { backgroundColor: colors.primary }]}>
                <Text style={[styles.mineOverlayText, { color: colors.primaryOnPrimary }]}>
                  İlanım
                </Text>
              </View>
            ) : null}
            {onToggleSave ? (
              <Pressable
                style={[styles.saveBtn, saved && styles.saveBtnActive]}
                onPress={(e) => {
                  e.stopPropagation();
                  onToggleSave();
                }}
                hitSlop={8}
              >
                <Ionicons
                  name={saved ? 'heart' : 'heart-outline'}
                  size={17}
                  color={saved ? '#EF4444' : '#FFFFFF'}
                />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Alt Overlay (GPS + Mesafe + Zaman) */}
        <View style={styles.coverBottomRow}>
          <View style={styles.coverBottomLeft}>
            {distanceLabel ? (
              <View style={styles.distanceOverlayPill}>
                <Ionicons name="navigate" size={12} color="#6EE7B7" />
                <Text style={styles.distanceOverlayText}>{distanceLabel}</Text>
              </View>
            ) : hasCoords ? (
              <View style={styles.gpsOverlayPill}>
                <Ionicons name="navigate" size={12} color="#A7F3D0" />
                <Text style={styles.gpsOverlayText}>GPS Konumlu</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.timeOverlayPill}>
            <Ionicons name="time-outline" size={12} color="#FFFFFF" />
            <Text style={styles.timeOverlayText}>{formatRelativeDate(item.created_at)}</Text>
          </View>
        </View>
      </View>

      {/* Kart İçerik Alanı */}
      <View style={styles.body}>
        <View style={styles.metaChipsRow}>
          <View style={[styles.categoryPill, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name={getCategoryIcon(item.category)} size={12} color={colors.primaryDark} />
            <Text style={[styles.categoryText, { color: colors.primaryDark }]}>
              {item.category}
            </Text>
          </View>

          {item.reward_note ? (
            <View style={[styles.rewardPill, { backgroundColor: colors.rewardBg }]}>
              <Ionicons name="gift-outline" size={12} color={colors.rewardText} />
              <Text style={[styles.rewardText, { color: colors.rewardText }]} numberOfLines={1}>
                {item.reward_note}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={[styles.locationRow, { backgroundColor: colors.background }]}>
          <View style={[styles.locationIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="location" size={14} color={colors.primary} />
          </View>
          <Text style={[styles.locationText, { color: colors.text }]} numberOfLines={1}>
            {item.location_name}
          </Text>
        </View>

        <View style={[styles.footer, { borderTopColor: colors.borderLight }]}>
          <View style={styles.ownerRow}>
            <View style={[styles.ownerAvatar, { backgroundColor: colors.surfaceMuted }]}>
              <Text style={[styles.ownerAvatarText, { color: colors.textSecondary }]}>
                {getInitials(item.owner_name)}
              </Text>
            </View>
            <Text style={[styles.ownerName, { color: colors.textSecondary }]} numberOfLines={1}>
              {item.owner_name}
            </Text>
          </View>

          <View style={[styles.detailPill, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.detailPillText, { color: colors.primaryDark }]}>İncele</Text>
            <Ionicons name="arrow-forward" size={13} color={colors.primaryDark} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 4,
  },
  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.985 }],
  },
  coverWrap: {
    width: '100%',
    height: 176,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  placeholderCover: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  coverTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DC2626',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  urgentBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  coverTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mineOverlayPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  mineOverlayText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  saveBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  coverBottomRow: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  coverBottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distanceOverlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(6, 78, 59, 0.88)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  distanceOverlayText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  gpsOverlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  gpsOverlayText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  timeOverlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  timeOverlayText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: SPACING.lg,
    gap: 8,
  },
  metaChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    maxWidth: '65%',
  },
  rewardText: {
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginTop: 2,
  },
  locationIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: 1,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  ownerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerAvatarText: {
    fontSize: 11,
    fontWeight: '800',
  },
  ownerName: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  detailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  detailPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
