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
        <Ionicons name="notifications-outline" size={32} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Bildirimler için giriş yap</Text>
        <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
          İlanlarına gelen yorumlar ve talepler burada görünür.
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
        <View style={[styles.topActionBar, { borderBottomColor: colors.borderLight }]}>
          <Text style={[styles.unreadLabel, { color: colors.textMuted }]}>
            {unreadCount} okunmamış
          </Text>
          <Pressable onPress={markAllRead} hitSlop={8}>
            <Text style={[styles.markAllText, { color: colors.text }]}>Tümünü okundu yap</Text>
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
                styles.row,
                {
                  borderBottomColor: colors.borderLight,
                  backgroundColor: item.is_read ? 'transparent' : colors.surface,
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

              <View style={styles.body}>
                <View style={styles.topLine}>
                  <Text style={[styles.actor, { color: colors.text }]} numberOfLines={1}>
                    {item.actor_name}
                  </Text>
                  <Text style={[styles.time, { color: colors.textMuted }]}>
                    {formatRelativeDate(item.created_at)}
                  </Text>
                </View>

                <Text style={[styles.itemTitle, { color: colors.textSecondary }]} numberOfLines={1}>
                  {isClaim ? 'Eşya talebi · ' : 'Yorum · '}
                  {item.item_title}
                </Text>

                <Text style={[styles.msg, { color: colors.text }]} numberOfLines={2}>
                  {item.message}
                </Text>
              </View>

              <View style={styles.rightCol}>
                {!item.is_read ? (
                  <View style={[styles.dot, { backgroundColor: colors.lost }]} />
                ) : null}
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
            <Ionicons name="notifications-off-outline" size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Bildirim yok</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              İlanlarına yorum veya eşya talebi geldiğinde burada görünür.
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  unreadLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  markAllText: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  listContent: {
    paddingBottom: 32,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actor: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  time: {
    fontSize: 11,
  },
  itemTitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  msg: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  rightCol: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  emptyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: 8,
  },
  emptyList: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 72,
    paddingHorizontal: SPACING.xxl,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  loginBtn: {
    marginTop: 12,
    paddingHorizontal: 24,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
