import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ItemCard } from '../components/ItemCard';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useItems } from '../context/ItemsContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';
import { calculateDistanceMeters } from '../utils/geo';

type FavoritesNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'FavoritesTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type FavFilter = 'all' | 'lost' | 'found' | 'resolved';

const FAV_FILTERS: { key: FavFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'lost', label: 'Kayıp' },
  { key: 'found', label: 'Bulunan' },
  { key: 'resolved', label: 'Teslim Edildi' },
];

export function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<FavoritesNavProp>();
  const { colors, gradients } = useTheme();
  const { user } = useAuth();
  const { items, refreshing, refreshItems } = useItems();
  const { savedIds, isSaved, toggleSave, userCoords } = useEngagement();

  const [filter, setFilter] = useState<FavFilter>('all');

  const savedItems = useMemo(
    () => items.filter((item) => savedIds.includes(item.id)),
    [items, savedIds]
  );

  const filteredSavedItems = useMemo(() => {
    return savedItems.filter((item) => {
      if (filter === 'lost') return item.type === 'lost' && item.status === 'open';
      if (filter === 'found') return item.type === 'found' && item.status === 'open';
      if (filter === 'resolved') return item.status === 'resolved';
      return true;
    });
  }, [savedItems, filter]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 14 }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Favorilerim</Text>
            <Text style={styles.headerSub}>Takibe aldığın kayıp ve bulunan eşyalar</Text>
          </View>
          {user ? (
            <View style={styles.countPill}>
              <Ionicons name="heart" size={14} color="#FCA5A5" />
              <Text style={styles.countPillText}>{savedItems.length}</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      {!user ? (
        <View style={styles.guestWrap}>
          <View
            style={[
              styles.guestCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.guestIconWrap, { backgroundColor: colors.lostSoft }]}>
              <Ionicons name="heart" size={34} color={colors.lost} />
            </View>
            <Text style={[styles.guestTitle, { color: colors.text }]}>
              Favorilerini Kaydetmek İçin Giriş Yap
            </Text>
            <Text style={[styles.guestSub, { color: colors.textSecondary }]}>
              İlgilendiğin ilanları kalp ikonuna dokunarak favorilerine ekle ve buradan tek
              ekranda takip et.
            </Text>

            <Pressable
              style={styles.fullWidth}
              onPress={() =>
                navigation.navigate('Auth', {
                  initialMode: 'login',
                  reason: 'Favori ilanlarını görmek ve kaydetmek için giriş yap.',
                  redirectToTab: 'FavoritesTab',
                })
              }
            >
              <LinearGradient
                colors={gradients.primaryBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Giriş Yap</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={[styles.secondaryBtn, { backgroundColor: colors.primarySoft }]}
              onPress={() =>
                navigation.navigate('Auth', {
                  initialMode: 'register',
                  reason: 'Hemen ücretsiz hesap oluşturup ilanları takibe al.',
                  redirectToTab: 'FavoritesTab',
                })
              }
            >
              <Ionicons name="person-add-outline" size={18} color={colors.primaryDark} />
              <Text style={[styles.secondaryBtnText, { color: colors.primaryDark }]}>
                Yeni Hesap Oluştur
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          data={filteredSavedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => refreshItems(true)}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            savedItems.length > 0 ? (
              <View style={styles.filterRow}>
                {FAV_FILTERS.map((tab) => {
                  const active = filter === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      style={[
                        styles.filterPill,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        active && {
                          backgroundColor: colors.primary,
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={() => setFilter(tab.key)}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          { color: active ? colors.primaryOnPrimary : colors.textSecondary },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const distanceMeters =
              userCoords && item.latitude != null && item.longitude != null
                ? calculateDistanceMeters(userCoords, {
                    latitude: item.latitude,
                    longitude: item.longitude,
                  })
                : null;
            return (
              <ItemCard
                item={item}
                isMine={item.user_id === user.id}
                saved={isSaved(item.id)}
                distanceMeters={distanceMeters}
                onToggleSave={() => toggleSave(item.id).catch(() => {})}
                onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.lostSoft }]}>
                <Ionicons name="heart-outline" size={34} color={colors.lost} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {savedItems.length === 0
                  ? 'Henüz favori ilanın yok'
                  : 'Bu filtrede favori ilan yok'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Keşfet ekranındaki ilanların sağ üstündeki kalp simgesine dokunarak favorilerine
                ekleyebilirsin.
              </Text>
              <Pressable
                style={styles.ctaWrap}
                onPress={() => navigation.navigate('HomeTab')}
              >
                <LinearGradient
                  colors={gradients.primaryBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaBtn}
                >
                  <Ionicons name="compass-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.ctaBtnText}>İlanları Keşfet</Text>
                </LinearGradient>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: 20,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: '#A1A1AA',
    marginTop: 3,
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  countPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: SPACING.md,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  guestWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  guestCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    borderWidth: 1,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  guestIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  guestTitle: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },
  guestSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: SPACING.xl,
  },
  fullWidth: {
    width: '100%',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: SPACING.xl,
    gap: 8,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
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
  ctaWrap: {
    marginTop: SPACING.md,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  ctaBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
