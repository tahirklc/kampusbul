import React, { useEffect } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';
import type { AppNotification } from '../types/item';
import { formatRelativeDate, getInitials } from '../utils/formatters';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

export function NotificationsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const {
    notifications,
    unreadCount,
    loadingNotifications,
    refreshNotifications,
    markRead,
    markAllRead,
    removeNotification,
  } = useEngagement();

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const handlePressNotification = async (notif: AppNotification) => {
    if (!notif.is_read) {
      await markRead(notif.id);
    }
    if (notif.item_id) {
      navigation.navigate('ItemDetail', { itemId: notif.item_id });
    }
  };

  if (!user) {
    return (
      <View style={[styles.emptyCenter, { backgroundColor: colors.background }]}>
        <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="notifications-outline" size={34} color={colors.primaryDark} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Bildirimler İçin Giriş Yap</Text>
        <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
          İlanlarına gelen yorumları ve "Bu Benim / Ben Buldum" taleplerini anında görmek için
          oturum aç.
        </Text>
        <Pressable
          style={[styles.loginBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('Auth', { initialMode: 'login' })}
        >
          <Text style={[styles.loginBtnText, { color: colors.primaryOnPrimary }]}>Giriş Yap</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {notifications.length > 0 && unreadCount > 0 ? (
        <View style={[styles.topActionBar, { borderBottomColor: colors.border }]}>
          <Text style={[styles.unreadLabel, { color: colors.textSecondary }]}>
            {unreadCount} okunmamış bildirim
          </Text>
          <Pressable
            style={[styles.markAllBtn, { backgroundColor: colors.primarySoft }]}
            onPress={markAllRead}
          >
            <Ionicons name="checkmark-done" size={15} color={colors.primaryDark} />
            <Text style={[styles.markAllText, { color: colors.primaryDark }]}>
              Tümünü Okundu Yap
            </Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingNotifications}
            onRefresh={refreshNotifications}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const isClaim = item.kind === 'claim';
          return (
            <Pressable
              style={[
                styles.card,
                {
                  backgroundColor: item.is_read ? colors.surface : colors.primarySoft,
                  borderColor: item.is_read ? colors.border : colors.primary,
                },
              ]}
              onPress={() => handlePressNotification(item)}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: isClaim ? colors.found : colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.avatarText,
                    { color: isClaim ? '#FFFFFF' : colors.primaryOnPrimary },
                  ]}
                >
                  {getInitials(item.actor_name)}
                </Text>
              </View>

              <View style={styles.cardBody}>
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.kindPill,
                      { backgroundColor: isClaim ? colors.foundSoft : colors.surfaceMuted },
                    ]}
                  >
                    <Ionicons
                      name={isClaim ? 'hand-left-outline' : 'chatbubble-outline'}
                      size={11}
                      color={isClaim ? colors.foundText : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.kindPillText,
                        { color: isClaim ? colors.foundText : colors.textSecondary },
                      ]}
                    >
                      {isClaim ? 'Eşya Talebi' : 'Yeni Yorum'}
                    </Text>
                  </View>
                  <Text style={[styles.timeText, { color: colors.textMuted }]}>
                    {formatRelativeDate(item.created_at)}
                  </Text>
                </View>

                <Text style={[styles.headline, { color: colors.text }]} numberOfLines={2}>
                  <Text style={styles.bold}>{item.actor_name}</Text> — {item.item_title}
                </Text>
                <Text
                  style={[styles.messageText, { color: colors.textSecondary }]}
                  numberOfLines={2}
                >
                  “{item.message}”
                </Text>
              </View>

              <View style={styles.rightCol}>
                {!item.is_read ? <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} /> : null}
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    removeNotification(item.id);
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyList}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="notifications-off-outline" size={34} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Henüz bildirimin yok</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Bir öğrenci senin ilanına yorum yazdığında veya "Bu Benim / Ben Buldum" bildirimi
              gönderdiğinde burada anında görünür.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  unreadLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '800',
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kindPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  kindPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  headline: {
    fontSize: 13,
    lineHeight: 18,
  },
  bold: {
    fontWeight: '800',
  },
  messageText: {
    fontSize: 12,
    lineHeight: 17,
  },
  rightCol: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingTop: 4,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  emptyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: 10,
  },
  emptyList: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: SPACING.xl,
    gap: 10,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  loginBtn: {
    marginTop: SPACING.sm,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
