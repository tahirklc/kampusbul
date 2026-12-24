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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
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
import { getCategoryIcon, getInitials } from '../utils/formatters';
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
  { key: 'resolved', label: 'Teslim Edildi' },
];

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<HomeNavProp>();
  const { colors, gradients, isDark, toggleTheme } = useTheme();
  const { user, displayName } = useAuth();
  const { items, loading, refreshing, error, refreshItems } = useItems();
  const {
    isSaved,
    toggleSave,
    unreadCount,
    userCoords,
    userLocationLabel,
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

  const firstName = displayName.split(' ')[0] || 'Öğrenci';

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
        err instanceof Error
          ? err.message
          : 'İlan kaydedilirken hata oluştu. Supabase SQL güncellemesinin çalıştırıldığından emin olun.'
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
      // Varsayılan: Acil + Aktif olanlar üstte, sonra en yeni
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
        reason: 'Yeni ilan eklemek için hesabınıza giriş yapın veya saniyeler içinde kayıt olun.',
        redirectToTab: 'CreateTab',
      });
      return;
    }
    navigation.navigate('CreateTab');
  };

  const handlePullRefresh = async () => {
    await Promise.all([refreshItems(true), refreshNotifications()]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredItems}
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
          <View>
            {/* Modern Gradyan Üst Alan */}
            <LinearGradient
              colors={gradients.hero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.hero, { paddingTop: insets.top + 14 }]}
            >
              <View style={styles.heroOrb} />

              <View style={styles.heroTopRow}>
                <View style={styles.brandRow}>
                  <View style={styles.brandIcon}>
                    <Image source={APP_LOGO} style={styles.brandLogoImg} resizeMode="cover" />
                  </View>
                  <View>
                    <Text style={styles.brandLabel}>KampüsBul</Text>
                    <Text style={styles.heroSub}>
                      {user ? `Hoş geldin, ${firstName}` : 'Giriş yapmadan ilanları keşfet'}
                    </Text>
                  </View>
                </View>

                <View style={styles.headerActions}>
                  {/* Karanlık / Aydınlık Tema Değiştirici */}
                  <Pressable style={styles.headerIconBtn} onPress={toggleTheme} hitSlop={6}>
                    <Ionicons
                      name={isDark ? 'sunny' : 'moon'}
                      size={18}
                      color={isDark ? '#FDE047' : '#FFFFFF'}
                    />
                  </Pressable>

                  {/* Bildirimler Zili */}
                  <Pressable
                    style={styles.headerIconBtn}
                    onPress={() => navigation.navigate('Notifications')}
                    hitSlop={6}
                  >
                    <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
                    {unreadCount > 0 ? (
                      <View style={styles.bellBadge}>
                        <Text style={styles.bellBadgeText}>
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>

                  {user ? (
                    <Pressable
                      style={styles.avatarBtn}
                      onPress={() => navigation.navigate('ProfileTab')}
                    >
                      <Text style={styles.avatarBtnText}>{getInitials(displayName)}</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={styles.loginPill}
                      onPress={() => navigation.navigate('Auth', { initialMode: 'login' })}
                    >
                      <Ionicons name="log-in-outline" size={15} color="#FFFFFF" />
                      <Text style={styles.loginPillText}>Giriş</Text>
                    </Pressable>
                  )}
                </View>
              </View>

              {/* Tıklanabilir Özet Kartları */}
              <View style={styles.statsRow}>
                <Pressable
                  style={[styles.statCard, activeFilter === 'lost' && styles.statCardActive]}
                  onPress={() => setActiveFilter(activeFilter === 'lost' ? 'all' : 'lost')}
                >
                  <View style={[styles.statDot, { backgroundColor: '#FCA5A5' }]} />
                  <Text style={styles.statValue}>{stats.lostCount}</Text>
                  <Text style={styles.statLabel}>Aktif Kayıp</Text>
                </Pressable>

                <Pressable
                  style={[styles.statCard, activeFilter === 'found' && styles.statCardActive]}
                  onPress={() => setActiveFilter(activeFilter === 'found' ? 'all' : 'found')}
                >
                  <View style={[styles.statDot, { backgroundColor: '#6EE7B7' }]} />
                  <Text style={styles.statValue}>{stats.foundCount}</Text>
                  <Text style={styles.statLabel}>Bulunan</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.statCard,
                    activeFilter === 'resolved' && styles.statCardActive,
                  ]}
                  onPress={() =>
                    setActiveFilter(activeFilter === 'resolved' ? 'all' : 'resolved')
                  }
                >
                  <View style={[styles.statDot, { backgroundColor: '#FCD34D' }]} />
                  <Text style={styles.statValue}>{stats.resolvedCount}</Text>
                  <Text style={styles.statLabel}>Teslim Edildi</Text>
                </Pressable>
              </View>
            </LinearGradient>

            {/* Yüzen Arama + Gelişmiş Filtre Barı */}
            <View style={styles.controlsWrap}>
              <View style={styles.searchBarRow}>
                <View
                  style={[
                    styles.searchWrap,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      shadowColor: colors.shadow,
                    },
                  ]}
                >
                  <Ionicons name="search-outline" size={19} color={colors.textMuted} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.text }]}
                    placeholder="Eşya, konum, ödül veya kategori ara..."
                    placeholderTextColor={colors.textMuted}
                    value={search}
                    onChangeText={setSearch}
                  />
                  {search.length > 0 ? (
                    <Pressable onPress={() => setSearch('')} hitSlop={8}>
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </Pressable>
                  ) : null}
                </View>

                <Pressable
                  style={[
                    styles.filterIconBtn,
                    {
                      backgroundColor:
                        activeAdvancedCount > 0 ? colors.primary : colors.surface,
                      borderColor: activeAdvancedCount > 0 ? colors.primary : colors.border,
                      shadowColor: colors.shadow,
                    },
                  ]}
                  onPress={() => setFilterModalOpen(true)}
                >
                  <Ionicons
                    name="options-outline"
                    size={21}
                    color={activeAdvancedCount > 0 ? colors.primaryOnPrimary : colors.text}
                  />
                  {activeAdvancedCount > 0 ? (
                    <View style={[styles.filterBadge, { borderColor: colors.surface }]}>
                      <Text style={styles.filterBadgeText}>{activeAdvancedCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>

              {/* Hızlı GPS Yakınımdakiler + Acil Şeridi */}
              <View style={styles.quickActionRow}>
                <Pressable
                  style={[
                    styles.nearbyBtn,
                    {
                      backgroundColor:
                        userCoords && sortBy === 'nearest' ? colors.found : colors.surface,
                      borderColor:
                        userCoords && sortBy === 'nearest' ? colors.found : colors.border,
                    },
                  ]}
                  onPress={handleToggleNearby}
                  disabled={locatingNearby}
                >
                  {locatingNearby ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons
                      name="navigate"
                      size={15}
                      color={userCoords && sortBy === 'nearest' ? '#FFFFFF' : colors.foundText}
                    />
                  )}
                  <Text
                    style={[
                      styles.nearbyBtnText,
                      {
                        color:
                          userCoords && sortBy === 'nearest' ? '#FFFFFF' : colors.text,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {locatingNearby
                      ? 'GPS Alınıyor...'
                      : userCoords && sortBy === 'nearest'
                        ? `Yakınımdakiler (${userLocationLabel ?? 'Aktif'})`
                        : 'Yakınımdakiler (GPS)'}
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.urgentToggleBtn,
                    {
                      backgroundColor: onlyUrgent ? colors.lost : colors.surface,
                      borderColor: onlyUrgent ? colors.lost : colors.border,
                    },
                  ]}
                  onPress={() => setOnlyUrgent((prev) => !prev)}
                >
                  <Ionicons
                    name="flash"
                    size={14}
                    color={onlyUrgent ? '#FFFFFF' : colors.lostText}
                  />
                  <Text
                    style={[
                      styles.urgentToggleText,
                      { color: onlyUrgent ? '#FFFFFF' : colors.lostText },
                    ]}
                  >
                    Acil
                  </Text>
                </Pressable>
              </View>

              {/* Hızlı Durum / Tür Sekmeleri */}
              <View style={styles.filterRow}>
                {FILTER_TABS.map((tab) => {
                  const active = activeFilter === tab.key;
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
                      onPress={() => setActiveFilter(tab.key)}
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

              {/* İkonlu Kategori Şeridi */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScroll}
              >
                {['Tümü', ...ITEM_CATEGORIES].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      style={[
                        styles.catChip,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        active && {
                          backgroundColor: colors.primary,
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      {cat !== 'Tümü' ? (
                        <Ionicons
                          name={getCategoryIcon(cat)}
                          size={13}
                          color={active ? colors.primaryOnPrimary : colors.textSecondary}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.catChipText,
                          { color: active ? colors.primaryOnPrimary : colors.textSecondary },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Sonuç Sayısı & Temizle */}
              <View style={styles.resultsBar}>
                <Text style={[styles.resultsText, { color: colors.textMuted }]}>
                  {filteredItems.length} ilan listeleniyor
                  {sortBy === 'nearest' ? ' • En Yakın' : ''}
                  {onlyUrgent ? ' • Acil' : ''}
                  {onlyWithPhoto ? ' • Fotoğraflı' : ''}
                  {onlyWithGps ? ' • GPS' : ''}
                </Text>
                {activeAdvancedCount > 0 || search.length > 0 ? (
                  <Pressable onPress={resetAllFilters}>
                    <Text style={[styles.clearLink, { color: colors.primary }]}>
                      Filtreleri Temizle
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {error ? (
                <View style={[styles.errorBanner, { backgroundColor: colors.lostSoft }]}>
                  <Ionicons name="cloud-offline-outline" size={20} color={colors.lostText} />
                  <View style={styles.errorBannerBody}>
                    <Text style={[styles.errorTitle, { color: colors.lostText }]}>
                      İlanlar yüklenemedi
                    </Text>
                    <Text style={[styles.errorSub, { color: colors.lostText }]}>{error}</Text>
                  </View>
                  <Pressable
                    style={[styles.retryBtn, { backgroundColor: colors.lost }]}
                    onPress={() => refreshItems(false)}
                  >
                    <Text style={styles.retryBtnText}>Tekrar</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.cardHorizontalPad}>
            <ItemCard
              item={item}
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
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.stateSub, { color: colors.textSecondary }]}>
                Kampüs ilanları yükleniyor...
              </Text>
            </View>
          ) : (
            <View style={styles.centerState}>
              <View style={[styles.emptyIconCircle, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="search-outline" size={32} color={colors.primaryDark} />
              </View>
              <Text style={[styles.stateTitle, { color: colors.text }]}>
                Eşleşen ilan bulunamadı
              </Text>
              <Text style={[styles.stateSub, { color: colors.textSecondary }]}>
                Farklı bir filtre deneyebilir veya kampüste ilk ilanı sen paylaşabilirsin.
              </Text>
              <Pressable style={styles.emptyCtaWrap} onPress={handleOpenCreate}>
                <LinearGradient
                  colors={gradients.primaryBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.emptyCta}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.emptyCtaText}>Yeni İlan Oluştur</Text>
                </LinearGradient>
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 32,
  },
  hero: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 42,
    borderBottomLeftRadius: RADIUS.xxl,
    borderBottomRightRadius: RADIUS.xxl,
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoImg: {
    width: '100%',
    height: '100%',
  },
  brandLabel: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  heroSub: {
    fontSize: 11,
    color: '#A1A1AA',
    fontWeight: '500',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#09090B',
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  loginPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    paddingHorizontal: 11,
    height: 38,
    borderRadius: 13,
  },
  loginPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: RADIUS.lg,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  statCardActive: {
    backgroundColor: 'rgba(255,255,255,0.26)',
    borderColor: '#FFFFFF',
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#D4D4D8',
    marginTop: 1,
  },
  controlsWrap: {
    paddingHorizontal: SPACING.lg,
    marginTop: -24,
    marginBottom: SPACING.md,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filterIconBtn: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  filterBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  nearbyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  nearbyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
  urgentToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  urgentToggleText: {
    fontSize: 12,
    fontWeight: '800',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: SPACING.sm,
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
  categoryScroll: {
    gap: 8,
    paddingVertical: 6,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  resultsText: {
    fontSize: 12,
    fontWeight: '700',
  },
  clearLink: {
    fontSize: 12,
    fontWeight: '800',
  },
  cardHorizontalPad: {
    paddingHorizontal: SPACING.lg,
  },
  errorBanner: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  errorBannerBody: {
    flex: 1,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  errorSub: {
    fontSize: 11,
    marginTop: 2,
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 46,
    paddingHorizontal: SPACING.xxl,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  stateSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyCtaWrap: {
    marginTop: SPACING.lg,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
