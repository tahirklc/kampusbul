import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  FilterModal,
  type FilterTab,
  type SortOption,
} from '../components/FilterModal';
import { ItemCard } from '../components/ItemCard';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useItems } from '../context/ItemsContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';
import { ITEM_CATEGORIES } from '../types/item';
import { calculateDistanceMeters } from '../utils/geo';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const APP_LOGO = require('../../assets/icon.png');

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'lost', label: 'Kayıp' },
  { key: 'found', label: 'Bulunan' },
  { key: 'resolved', label: 'Teslim' },
];

export function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const { colors, isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { items, loading, refreshing, error, refreshItems } = useItems();
  const {
    isSaved,
    toggleSave,
    unreadCount,
    userCoords,
    locatingNearby,
    enableNearbyLocation,
    clearNearbyLocation,
    refreshNotifications,
  } = useEngagement();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [onlyWithPhoto, setOnlyWithPhoto] = useState(false);
  const [onlyWithGps, setOnlyWithGps] = useState(false);
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');

  const stats = useMemo(() => {
    const lostCount = items.filter((i) => i.type === 'lost' && i.status === 'open').length;
    const foundCount = items.filter((i) => i.type === 'found' && i.status === 'open').length;
    const resolvedCount = items.filter((i) => i.status === 'resolved').length;
    return { lostCount, foundCount, resolvedCount };
  }, [items]);

  const distanceMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!userCoords) return map;
    for (const item of items) {
      if (item.latitude != null && item.longitude != null) {
        map.set(
          item.id,
          calculateDistanceMeters(userCoords, {
            latitude: item.latitude,
            longitude: item.longitude,
          })
        );
      }
    }
    return map;
  }, [items, userCoords]);

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (activeFilter !== 'all') count += 1;
    if (selectedCategory !== 'Tümü') count += 1;
    if (sortBy !== 'newest') count += 1;
    if (onlyWithPhoto) count += 1;
    if (onlyWithGps) count += 1;
    if (onlyUrgent) count += 1;
    return count;
  }, [activeFilter, selectedCategory, sortBy, onlyWithPhoto, onlyWithGps, onlyUrgent]);

  const resetAllFilters = () => {
    setSearch('');
    setActiveFilter('all');
    setSelectedCategory('Tümü');
    setSortBy('newest');
    setOnlyWithPhoto(false);
    setOnlyWithGps(false);
    setOnlyUrgent(false);
  };

  const handleToggleNearby = async () => {
    if (userCoords && sortBy === 'nearest') {
      clearNearbyLocation();
      setSortBy('newest');
      return;
    }
    try {
      await enableNearbyLocation();
      setSortBy('nearest');
    } catch (err) {
      Alert.alert(
        'Konum Alınamadı',
        err instanceof Error ? err.message : 'GPS konum izni verilmedi.'
      );
    }
  };

  const handleCardToggleSave = async (itemId: string) => {
    if (!user) {
      navigation.navigate('Auth', {
        initialMode: 'login',
        reason: 'İlanları favorilerine kaydetmek için giriş yap.',
      });
      return;
    }
    try {
      await toggleSave(itemId);
    } catch (err) {
      Alert.alert(
        'Kaydedilemedi',
        err instanceof Error ? err.message : 'İlan kaydedilirken hata oluştu.'
      );
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (activeFilter === 'lost' && (item.type !== 'lost' || item.status !== 'open')) {
        return false;
      }
      if (activeFilter === 'found' && (item.type !== 'found' || item.status !== 'open')) {
        return false;
      }
      if (activeFilter === 'resolved' && item.status !== 'resolved') {
        return false;
      }
      if (selectedCategory !== 'Tümü' && item.category !== selectedCategory) {
        return false;
      }
      if (onlyWithPhoto && !item.image_url) {
        return false;
      }
      if (onlyWithGps && (item.latitude == null || item.longitude == null)) {
        return false;
      }
      if (onlyUrgent && !item.is_urgent) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.title} ${item.description} ${item.location_name} ${item.category} ${item.owner_name} ${item.reward_note ?? ''}`.toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'nearest') {
        const da = distanceMap.get(a.id) ?? Number.POSITIVE_INFINITY;
        const db = distanceMap.get(b.id) ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
      }
      if (sortBy === 'oldest') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title, 'tr');
      }
      const aBoost = a.is_urgent && a.status === 'open' ? 1 : 0;
      const bBoost = b.is_urgent && b.status === 'open' ? 1 : 0;
      if (aBoost !== bBoost) return bBoost - aBoost;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [
    items,
    search,
    activeFilter,
    selectedCategory,
    onlyWithPhoto,
    onlyWithGps,
    onlyUrgent,
    sortBy,
    distanceMap,
  ]);

  const handleOpenCreate = () => {
    if (!user) {
      navigation.navigate('Auth', {
        initialMode: 'login',
        reason: 'Yeni ilan eklemek için giriş yap veya hesap oluştur.',
        redirectToTab: 'CreateTab',
      });
      return;
    }
    navigation.navigate('CreateTab');
  };

  const handlePullRefresh = async () => {
    await Promise.all([refreshItems(true), refreshNotifications()]);
  };

  const isNearbyActive = Boolean(userCoords && sortBy === 'nearest');

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Sade Üst Navigasyon Barı (Papara / Vinted çizgisi) */}
      <View style={styles.topBar}>
        <View style={styles.brandGroup}>
          <Image source={APP_LOGO} style={styles.logoMark} resizeMode="cover" />
          <Text style={[styles.brandName, { color: colors.text }]}>KampüsBul</Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
            onPress={toggleTheme}
            hitSlop={6}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={19}
              color={colors.text}
            />
          </Pressable>

          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
            onPress={() => navigation.navigate('Notifications')}
            hitSlop={6}
          >
            <Ionicons name="notifications-outline" size={19} color={colors.text} />
            {unreadCount > 0 ? (
              <View style={[styles.bellDot, { borderColor: colors.background }]} />
            ) : null}
          </Pressable>

          {!user ? (
            <Pressable
              style={[styles.loginBtn, { backgroundColor: colors.primary }]}
              onPress={() => navigation.navigate('Auth', { initialMode: 'login' })}
            >
              <Text style={[styles.loginBtnText, { color: colors.primaryOnPrimary }]}>
                Giriş
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        key={layoutMode}
        data={filteredItems}
        numColumns={layoutMode === 'grid' ? 2 : 1}
        columnWrapperStyle={layoutMode === 'grid' ? styles.gridRow : undefined}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* Sade Arama + Filtre Çubuğu */}
            <View style={styles.searchRow}>
              <View style={[styles.searchBox, { backgroundColor: colors.surface }]}>
                <Ionicons name="search-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Eşya, konum veya kategori ara"
                  placeholderTextColor={colors.textMuted}
                  value={search}
                  onChangeText={setSearch}
                />
                {search.length > 0 ? (
                  <Pressable onPress={() => setSearch('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={17} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                style={[
                  styles.filterBtn,
                  {
                    backgroundColor: activeAdvancedCount > 0 ? colors.primary : colors.surface,
                  },
                ]}
                onPress={() => setFilterModalOpen(true)}
              >
                <Ionicons
                  name="options-outline"
                  size={20}
                  color={activeAdvancedCount > 0 ? colors.primaryOnPrimary : colors.text}
                />
                {activeAdvancedCount > 0 ? (
                  <View style={[styles.filterDot, { borderColor: colors.background }]} />
                ) : null}
              </Pressable>
            </View>

            {/* Alt Çizgili Durum Sekmeleri (Airbnb / X / Papara tarzı) */}
            <View style={[styles.tabBar, { borderBottomColor: colors.borderLight }]}>
              {FILTER_TABS.map((tab) => {
                const active = activeFilter === tab.key;
                const count =
                  tab.key === 'all'
                    ? items.length
                    : tab.key === 'lost'
                      ? stats.lostCount
                      : tab.key === 'found'
                        ? stats.foundCount
                        : stats.resolvedCount;
                return (
                  <Pressable
                    key={tab.key}
                    style={[
                      styles.tabItem,
                      active && { borderBottomColor: colors.primary },
                    ]}
                    onPress={() => setActiveFilter(tab.key)}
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
                    <Text
                      style={[
                        styles.tabCount,
                        { color: active ? colors.textSecondary : colors.textMuted },
                      ]}
                    >
                      {count}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Yatay Hızlı Filtreler (Yakınımdakiler, Acil + Kategoriler) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              <Pressable
                style={[
                  styles.chip,
                  {
                    backgroundColor: isNearbyActive ? colors.primary : colors.surface,
                    borderColor: isNearbyActive ? colors.primary : colors.border,
                  },
                ]}
                onPress={handleToggleNearby}
                disabled={locatingNearby}
              >
                {locatingNearby ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <Ionicons
                    name="navigate-outline"
                    size={13}
                    color={isNearbyActive ? colors.primaryOnPrimary : colors.text}
                  />
                )}
                <Text
                  style={[
                    styles.chipText,
                    { color: isNearbyActive ? colors.primaryOnPrimary : colors.text },
                  ]}
                >
                  Yakınımda
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.chip,
                  {
                    backgroundColor: onlyUrgent ? colors.lost : colors.surface,
                    borderColor: onlyUrgent ? colors.lost : colors.border,
                  },
                ]}
                onPress={() => setOnlyUrgent((prev) => !prev)}
              >
                <View
                  style={[
                    styles.urgentDot,
                    { backgroundColor: onlyUrgent ? '#FFFFFF' : colors.lost },
                  ]}
                />
                <Text
                  style={[
                    styles.chipText,
                    { color: onlyUrgent ? '#FFFFFF' : colors.text },
                  ]}
                >
                  Acil
                </Text>
              </Pressable>

              <View style={[styles.chipDivider, { backgroundColor: colors.border }]} />

              {['Tümü', ...ITEM_CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : 'transparent',
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.primaryOnPrimary : colors.textSecondary },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Sonuç Özeti + Izgara/Liste Geçişi */}
            <View style={styles.toolbarRow}>
              <Text style={[styles.toolbarText, { color: colors.textMuted }]}>
                {filteredItems.length} ilan
                {isNearbyActive ? ' · En yakın' : ''}
                {onlyUrgent ? ' · Acil' : ''}
              </Text>

              <View style={styles.toolbarRight}>
                {activeAdvancedCount > 0 || search.length > 0 ? (
                  <Pressable onPress={resetAllFilters} hitSlop={8}>
                    <Text style={[styles.clearText, { color: colors.text }]}>Temizle</Text>
                  </Pressable>
                ) : null}

                <Pressable
                  style={[styles.layoutToggle, { backgroundColor: colors.surface }]}
                  onPress={() => setLayoutMode((m) => (m === 'grid' ? 'list' : 'grid'))}
                  hitSlop={6}
                >
                  <Ionicons
                    name={layoutMode === 'grid' ? 'list-outline' : 'grid-outline'}
                    size={16}
                    color={colors.text}
                  />
                </Pressable>
              </View>
            </View>

            {error ? (
              <View style={[styles.errorRow, { backgroundColor: colors.lostSoft }]}>
                <Text style={[styles.errorText, { color: colors.lostText }]} numberOfLines={2}>
                  {error}
                </Text>
                <Pressable onPress={() => refreshItems(false)}>
                  <Text style={[styles.retryText, { color: colors.lostText }]}>Yenile</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={layoutMode === 'grid' ? styles.gridCol : undefined}>
            <ItemCard
              item={item}
              variant={layoutMode}
              isMine={Boolean(user && item.user_id === user.id)}
              saved={isSaved(item.id)}
              onToggleSave={() => handleCardToggleSave(item.id)}
              distanceMeters={distanceMap.get(item.id) ?? null}
              onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
            />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="small" color={colors.text} />
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>Yükleniyor...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>İlan bulunamadı</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Filtrelerini değiştir veya yeni bir ilan ekle.
              </Text>
              <Pressable
                style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
                onPress={handleOpenCreate}
              >
                <Text style={[styles.emptyBtnText, { color: colors.primaryOnPrimary }]}>
                  Yeni İlan Oluştur
                </Text>
              </Pressable>
            </View>
          )
        }
      />

      <FilterModal
        visible={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        activeFilter={activeFilter}
        onChangeFilter={setActiveFilter}
        selectedCategory={selectedCategory}
        onChangeCategory={setSelectedCategory}
        sortBy={sortBy}
        onChangeSort={setSortBy}
        onlyWithPhoto={onlyWithPhoto}
        onTogglePhoto={setOnlyWithPhoto}
        onlyWithGps={onlyWithGps}
        onToggleGps={setOnlyWithGps}
        onlyUrgent={onlyUrgent}
        onToggleUrgent={setOnlyUrgent}
        hasUserCoords={Boolean(userCoords)}
        onRequestNearby={handleToggleNearby}
        onReset={resetAllFilters}
        resultCount={filteredItems.length}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 8,
    paddingBottom: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 30,
    height: 30,
    borderRadius: 8,
  },
  brandName: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E11D48',
    borderWidth: 1.5,
  },
  loginBtn: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 32,
  },
  headerContainer: {
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 14,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E11D48',
    borderWidth: 1.5,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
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
  tabCount: {
    fontSize: 11,
    fontWeight: '600',
  },
  chipsScroll: {
    gap: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  urgentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chipDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  toolbarText: {
    fontSize: 12,
    fontWeight: '600',
  },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  layoutToggle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    gap: 12,
  },
  gridCol: {
    flex: 1,
    maxWidth: '50%',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 10,
    gap: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  retryText: {
    fontSize: 12,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: SPACING.xl,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
