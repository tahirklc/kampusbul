import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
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
import { CampusMapView } from '../components/CampusMapView';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useItems } from '../context/ItemsContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';
import { formatRelativeDate, getCategoryIcon } from '../utils/formatters';
import { calculateDistanceMeters, formatDistance } from '../utils/geo';
import type { MapTileStyle } from '../utils/leafletHtml';

type MapNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'MapTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type MapFilter = 'all' | 'lost' | 'found' | 'resolved';

const MAP_FILTERS: { key: MapFilter; label: string; dot?: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'lost', label: 'Kayıp', dot: '#E11D48' },
  { key: 'found', label: 'Bulunan', dot: '#10B981' },
  { key: 'resolved', label: 'Teslim', dot: '#71717A' },
];

export function MapScreen() {
  const navigation = useNavigation<MapNavProp>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { items, refreshItems } = useItems();
  const {
    userCoords,
    locatingNearby,
    enableNearbyLocation,
    isSaved,
    toggleSave,
  } = useEngagement();

  const [filter, setFilter] = useState<MapFilter>('all');
  const [mapStyle, setMapStyle] = useState<MapTileStyle>('street');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{
    latitude: number;
    longitude: number;
    zoom?: number;
    seq: number;
  } | null>(null);

  const geoItems = useMemo(
    () => items.filter((item) => item.latitude != null && item.longitude != null),
    [items]
  );

  const filteredGeoItems = useMemo(() => {
    return geoItems.filter((item) => {
      if (filter === 'lost') return item.type === 'lost' && item.status === 'open';
      if (filter === 'found') return item.type === 'found' && item.status === 'open';
      if (filter === 'resolved') return item.status === 'resolved';
      return true;
    });
  }, [geoItems, filter]);

  const selectedItem = useMemo(
    () => filteredGeoItems.find((i) => i.id === selectedId) ?? null,
    [filteredGeoItems, selectedId]
  );

  const selectedDistance = useMemo(() => {
    if (!selectedItem || !userCoords || selectedItem.latitude == null || selectedItem.longitude == null) {
      return null;
    }
    return formatDistance(
      calculateDistanceMeters(userCoords, {
        latitude: selectedItem.latitude,
        longitude: selectedItem.longitude,
      })
    );
  }, [selectedItem, userCoords]);

  const handleSelectFilter = (next: MapFilter) => {
    setFilter(next);
    setSelectedId(null);
    setFitSignal((n) => n + 1);
  };

  const handleLocateMe = async () => {
    try {
      const coords = await enableNearbyLocation();
      setFocusRequest({
        latitude: coords.latitude,
        longitude: coords.longitude,
        zoom: 16,
        seq: Date.now(),
      });
    } catch (err) {
      Alert.alert(
        'Konum Alınamadı',
        err instanceof Error ? err.message : 'GPS konum izni verilmedi.'
      );
    }
  };

  const handleSelectItem = (itemId: string) => {
    setSelectedId(itemId);
    const target = filteredGeoItems.find((i) => i.id === itemId);
    if (target && target.latitude != null && target.longitude != null) {
      setFocusRequest({
        latitude: target.latitude,
        longitude: target.longitude,
        zoom: 16,
        seq: Date.now(),
      });
    }
  };

  const handleOpenDirections = async () => {
    if (!selectedItem || selectedItem.latitude == null || selectedItem.longitude == null) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${selectedItem.latitude},${selectedItem.longitude}`;
    await Linking.openURL(url).catch(() => {});
  };

  const handleSaveSelected = async () => {
    if (!selectedItem) return;
    if (!user) {
      navigation.navigate('Auth', {
        initialMode: 'login',
        reason: 'İlanı favorilerine eklemek için giriş yap.',
      });
      return;
    }
    await toggleSave(selectedItem.id).catch(() => {});
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Minimalist Üst Bar + Filtreler */}
      <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Harita</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {filteredGeoItems.length} konumlu ilan
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={[
                styles.headerIconBtn,
                {
                  backgroundColor: mapStyle === 'satellite' ? colors.primary : colors.surface,
                },
              ]}
              onPress={() => setMapStyle((s) => (s === 'street' ? 'satellite' : 'street'))}
              hitSlop={6}
            >
              <Ionicons
                name="layers-outline"
                size={18}
                color={mapStyle === 'satellite' ? colors.primaryOnPrimary : colors.text}
              />
            </Pressable>
            <Pressable
              style={[styles.headerIconBtn, { backgroundColor: colors.surface }]}
              onPress={() => {
                refreshItems(true);
                setFitSignal((n) => n + 1);
              }}
              hitSlop={6}
            >
              <Ionicons name="refresh-outline" size={18} color={colors.text} />
            </Pressable>
            <Pressable
              style={[styles.headerIconBtn, { backgroundColor: colors.surface }]}
              onPress={() => setFitSignal((n) => n + 1)}
              hitSlop={6}
            >
              <Ionicons name="scan-outline" size={18} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.filterRow}>
          {MAP_FILTERS.map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => handleSelectFilter(tab.key)}
              >
                {tab.dot ? (
                  <View
                    style={[
                      styles.filterDot,
                      { backgroundColor: active ? colors.primaryOnPrimary : tab.dot },
                    ]}
                  />
                ) : null}
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.primaryOnPrimary : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* İnteraktif Harita Alanı */}
      <View style={styles.mapArea}>
        <CampusMapView
          items={filteredGeoItems}
          selectedId={selectedId}
          userCoords={userCoords}
          interactive
          mapStyle={mapStyle}
          fitSignal={fitSignal}
          focusRequest={focusRequest}
          onSelectItem={handleSelectItem}
          onClearSelection={() => setSelectedId(null)}
        />

        {/* Yüzen GPS Konumuma Git Butonu */}
        <Pressable
          style={[
            styles.gpsFab,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              bottom: selectedItem ? 186 : 20,
            },
          ]}
          onPress={handleLocateMe}
          disabled={locatingNearby}
        >
          {locatingNearby ? (
            <ActivityIndicator size="small" color={colors.text} />
          ) : (
            <Ionicons
              name={userCoords ? 'locate' : 'locate-outline'}
              size={20}
              color={colors.text}
            />
          )}
        </Pressable>

        {/* Konumlu ilan yoksa sade yönlendirme kartı */}
        {filteredGeoItems.length === 0 ? (
          <View
            style={[
              styles.emptyBanner,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            <View style={styles.emptyCopy}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Haritada gösterilecek ilan yok
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                İlan eklerken "GPS ile Al" veya "Haritadan Seç" kullandığında eşyalar burada görünür.
              </Text>
            </View>
            <Pressable
              style={[styles.addBtn, { backgroundColor: colors.primary }]}
              onPress={() => navigation.navigate('CreateTab')}
            >
              <Text style={[styles.addBtnText, { color: colors.primaryOnPrimary }]}>Ekle</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Seçili İlan Önizleme Kartı (Airbnb Map Sheet Stili) */}
        {selectedItem ? (
          <Pressable
            style={[
              styles.previewSheet,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
            onPress={() => navigation.navigate('ItemDetail', { itemId: selectedItem.id })}
          >
            <View style={[styles.previewThumb, { backgroundColor: colors.surface }]}>
              {selectedItem.image_url ? (
                <Image
                  source={{ uri: selectedItem.image_url }}
                  style={styles.fullImg}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.emptyThumb}>
                  <Ionicons
                    name={getCategoryIcon(selectedItem.category)}
                    size={26}
                    color={colors.textMuted}
                  />
                </View>
              )}
            </View>

            <View style={styles.previewBody}>
              <View style={styles.previewTopRow}>
                <StatusBadge type={selectedItem.type} status={selectedItem.status} compact />
                {selectedItem.is_urgent && selectedItem.status === 'open' ? (
                  <Text style={[styles.urgentText, { color: colors.lost }]}>· Acil</Text>
                ) : null}
                <Text style={[styles.previewTime, { color: colors.textMuted }]}>
                  {formatRelativeDate(selectedItem.created_at)}
                </Text>
                <Pressable onPress={() => setSelectedId(null)} hitSlop={8}>
                  <Ionicons name="close" size={18} color={colors.textMuted} />
                </Pressable>
              </View>

              <Text style={[styles.previewTitle, { color: colors.text }]} numberOfLines={1}>
                {selectedItem.title}
              </Text>

              <Text
                style={[styles.previewLoc, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {selectedDistance ? `${selectedDistance} · ` : ''}
                {selectedItem.location_name}
              </Text>

              <View style={styles.previewActions}>
                <Pressable
                  style={[styles.detailBtn, { backgroundColor: colors.primary }]}
                  onPress={() => navigation.navigate('ItemDetail', { itemId: selectedItem.id })}
                >
                  <Text style={[styles.detailBtnText, { color: colors.primaryOnPrimary }]}>
                    İlanı İncele
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.smallIconBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                  onPress={handleOpenDirections}
                  hitSlop={6}
                >
                  <Ionicons name="navigate-outline" size={16} color={colors.text} />
                </Pressable>

                <Pressable
                  style={[
                    styles.smallIconBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                  onPress={handleSaveSelected}
                  hitSlop={6}
                >
                  <Ionicons
                    name={isSaved(selectedItem.id) ? 'heart' : 'heart-outline'}
                    size={16}
                    color={isSaved(selectedItem.id) ? colors.lost : colors.text}
                  />
                </Pressable>
              </View>
            </View>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 7,
  },
  filterPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  mapArea: {
    flex: 1,
    position: 'relative',
  },
  gpsFab: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 5,
  },
  emptyBanner: {
    position: 'absolute',
    left: 16,
    right: 72,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  emptyCopy: {
    flex: 1,
    gap: 2,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 11,
    lineHeight: 16,
  },
  addBtn: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewSheet: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 16,
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  previewThumb: {
    width: 96,
    height: 112,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  emptyThumb: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBody: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 4,
  },
  previewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  urgentText: {
    fontSize: 11,
    fontWeight: '700',
  },
  previewTime: {
    fontSize: 11,
    marginLeft: 'auto',
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  previewLoc: {
    fontSize: 12,
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  detailBtn: {
    flex: 1,
    height: 34,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  smallIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
