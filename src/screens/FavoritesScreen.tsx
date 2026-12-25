import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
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
  { key: 'resolved', label: 'Teslim' },
];

export function FavoritesScreen() {
  const navigation = useNavigation<FavoritesNavProp>();
  const { colors } = useTheme();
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
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Sade Üst Başlık */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Favoriler</Text>
        {user ? (
          <Text style={[styles.countText, { color: colors.textMuted }]}>
            {savedItems.length} kayıtlı
          </Text>
        ) : null}
      </View>

      {!user ? (
        <View style={styles.centerState}>
          <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
            <Ionicons name="heart-outline" size={30} color={colors.text} />
          </View>
          <Text style={[styles.stateTitle, { color: colors.text }]}>
            Favorilerini burada sakla
          </Text>
          <Text style={[styles.stateSub, { color: colors.textSecondary }]}>
            İlgilendiğin ilanları kalp simgesine dokunarak kaydet ve tek yerden takip et.
          </Text>

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={() =>
              navigation.navigate('Auth', {
                initialMode: 'login',
                reason: 'Favori ilanlarını görmek ve kaydetmek için giriş yap.',
                redirectToTab: 'FavoritesTab',
              })
            }
          >
            <Text style={[styles.primaryBtnText, { color: colors.primaryOnPrimary }]}>
              Giriş Yap
            </Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryBtn, { borderColor: colors.border }]}
            onPress={() =>
              navigation.navigate('Auth', {
                initialMode: 'register',
                reason: 'Ücretsiz hesap oluşturup ilanları takibe al.',
                redirectToTab: 'FavoritesTab',
              })
            }
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Hesap Oluştur</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredSavedItems}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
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
              <View style={[styles.tabBar, { borderBottomColor: colors.borderLight }]}>
                {FAV_FILTERS.map((tab) => {
                  const active = filter === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      style={[
                        styles.tabItem,
                        active && { borderBottomColor: colors.primary },
                      ]}
                      onPress={() => setFilter(tab.key)}
                    >
                      <Text
                        style={[
                          styles.tabText,
                          { color: active ? colors.text : colors.textMuted },
                          active && styles.tabTextActive,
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
              <View style={styles.gridCol}>
                <ItemCard
                  item={item}
                  variant="grid"
                  isMine={item.user_id === user.id}
                  saved={isSaved(item.id)}
                  distanceMeters={distanceMeters}
                  onToggleSave={() => toggleSave(item.id).catch(() => {})}
                  onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
                <Ionicons name="heart-outline" size={30} color={colors.textMuted} />
              </View>
              <Text style={[styles.stateTitle, { color: colors.text }]}>
                {savedItems.length === 0 ? 'Henüz favorin yok' : 'Bu filtrede ilan yok'}
              </Text>
              <Text style={[styles.stateSub, { color: colors.textSecondary }]}>
                Keşfet ekranındaki ilanların kalp simgesine basarak buraya ekleyebilirsin.
              </Text>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('HomeTab')}
              >
                <Text style={[styles.primaryBtnText, { color: colors.primaryOnPrimary }]}>
                  İlanları Keşfet
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 32,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: '800',
  },
  gridRow: {
    gap: 12,
  },
  gridCol: {
    flex: 1,
    maxWidth: '50%',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    paddingVertical: 64,
    gap: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  stateSub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  primaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
