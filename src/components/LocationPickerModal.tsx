import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import {
  fetchCurrentCoordinates,
  reverseGeocodeCoords,
} from '../services/deviceFeatures';
import { RADIUS, SPACING } from '../theme/theme';
import type { ItemType } from '../types/item';
import type { Coordinates } from '../utils/geo';
import {
  buildLocationPickerHtml,
  type MapTileStyle,
} from '../utils/leafletHtml';

export interface PickedMapLocation {
  latitude: number;
  longitude: number;
  label: string;
}

interface LocationPickerModalProps {
  visible: boolean;
  itemType: ItemType;
  initialCoords?: Coordinates | null;
  userCoords?: Coordinates | null;
  onClose: () => void;
  onConfirm: (location: PickedMapLocation) => void;
}

const DEFAULT_TURKEY_CENTER: Coordinates = {
  latitude: 39.9255,
  longitude: 32.8663,
};

export function LocationPickerModal({
  visible,
  itemType,
  initialCoords = null,
  userCoords = null,
  onClose,
  onConfirm,
}: LocationPickerModalProps) {
  const { colors, isDark } = useTheme();
  const webViewRef = useRef<WebView<{}>>(null);
  const geocodeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geocodeSeqRef = useRef(0);

  const startCoords = initialCoords ?? userCoords ?? DEFAULT_TURKEY_CENTER;
  const startZoom = initialCoords ? 17 : userCoords ? 16 : 6;

  const [ready, setReady] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapTileStyle>('street');
  const [isMoving, setIsMoving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [localUserCoords, setLocalUserCoords] = useState<Coordinates | null>(userCoords);
  const [selectedCoords, setSelectedCoords] = useState<Coordinates>(startCoords);
  const [resolvedLabel, setResolvedLabel] = useState<string>('');
  const [resolvingAddress, setResolvingAddress] = useState(false);

  const pinColor = itemType === 'found' ? colors.found : colors.lost;

  // Reset state whenever modal opens
  useEffect(() => {
    if (!visible) return;
    const nextStart = initialCoords ?? userCoords ?? DEFAULT_TURKEY_CENTER;
    setReady(false);
    setMapStyle('street');
    setIsMoving(false);
    setLocalUserCoords(userCoords);
    setSelectedCoords(nextStart);
    setResolvedLabel('');
    setResolvingAddress(false);

    return () => {
      if (geocodeTimerRef.current) {
        clearTimeout(geocodeTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Build HTML fresh each time modal becomes visible
  const html = useMemo(() => {
    if (!visible) return '';
    return buildLocationPickerHtml({
      initialCenter: startCoords,
      initialZoom: startZoom,
      userCoords: localUserCoords,
      isDark,
      mapStyle: 'street',
      pinColor,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (!ready || !visible) return;
    webViewRef.current?.injectJavaScript(
      `window.setPickerStyle && window.setPickerStyle(${JSON.stringify(isDark)}, ${JSON.stringify(mapStyle)}); true;`
    );
  }, [ready, visible, isDark, mapStyle]);

  const scheduleReverseGeocode = (lat: number, lng: number) => {
    if (geocodeTimerRef.current) {
      clearTimeout(geocodeTimerRef.current);
    }

    const seq = ++geocodeSeqRef.current;
    setResolvingAddress(true);

    geocodeTimerRef.current = setTimeout(async () => {
      const label = await reverseGeocodeCoords(lat, lng);
      if (seq === geocodeSeqRef.current) {
        setResolvedLabel(label);
        setResolvingAddress(false);
      }
    }, 420);
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: string;
        latitude?: number;
        longitude?: number;
      };
      if (msg.type === 'ready') {
        setReady(true);
      } else if (msg.type === 'moveStart') {
        setIsMoving(true);
      } else if (
        msg.type === 'centerChanged' &&
        typeof msg.latitude === 'number' &&
        typeof msg.longitude === 'number'
      ) {
        setIsMoving(false);
        setSelectedCoords({ latitude: msg.latitude, longitude: msg.longitude });
        scheduleReverseGeocode(msg.latitude, msg.longitude);
      }
    } catch {
      // ignore malformed messages
    }
  };

  const handleLocateMe = async () => {
    setLocating(true);
    try {
      const coords = await fetchCurrentCoordinates();
      setLocalUserCoords(coords);
      webViewRef.current?.injectJavaScript(
        `window.setPickerUserCoords && window.setPickerUserCoords(${JSON.stringify(coords)});` +
          `window.focusPickerLocation && window.focusPickerLocation(${coords.latitude}, ${coords.longitude}, 18); true;`
      );
    } catch (err) {
      Alert.alert(
        'Konum Alınamadı',
        err instanceof Error ? err.message : 'GPS konum izni verilmedi.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleZoom = (delta: number) => {
    webViewRef.current?.injectJavaScript(
      `window.zoomPicker && window.zoomPicker(${delta}); true;`
    );
  };

  const handleConfirm = async () => {
    let finalLabel = resolvedLabel;
    if (!finalLabel || resolvingAddress) {
      finalLabel = await reverseGeocodeCoords(
        selectedCoords.latitude,
        selectedCoords.longitude
      );
    }

    onConfirm({
      latitude: selectedCoords.latitude,
      longitude: selectedCoords.longitude,
      label: finalLabel,
    });
  };

  const coordsText = `${selectedCoords.latitude.toFixed(6)}, ${selectedCoords.longitude.toFixed(6)}`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Üst Başlık Barı */}
        <SafeAreaView
          edges={['top']}
          style={[
            styles.headerWrap,
            { backgroundColor: colors.background, borderBottomColor: colors.borderLight },
          ]}
        >
          <View style={styles.header}>
            <Pressable
              style={[styles.circleBtn, { backgroundColor: colors.surface }]}
              onPress={onClose}
              hitSlop={8}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>

            <View style={styles.headerCenter}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                Haritadan Konum Seç
              </Text>
              <Text style={[styles.headerSub, { color: colors.textMuted }]}>
                Haritayı kaydır veya istediğin noktaya dokun
              </Text>
            </View>

            <Pressable
              style={[
                styles.styleToggle,
                {
                  backgroundColor: mapStyle === 'satellite' ? colors.primary : colors.surface,
                  borderColor: mapStyle === 'satellite' ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setMapStyle((s) => (s === 'street' ? 'satellite' : 'street'))}
              hitSlop={6}
            >
              <Ionicons
                name="layers-outline"
                size={15}
                color={mapStyle === 'satellite' ? colors.primaryOnPrimary : colors.text}
              />
              <Text
                style={[
                  styles.styleToggleText,
                  { color: mapStyle === 'satellite' ? colors.primaryOnPrimary : colors.text },
                ]}
              >
                {mapStyle === 'satellite' ? 'Harita' : 'Uydu'}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>

        {/* İnteraktif Harita + Sabit Merkez Pini */}
        <View style={styles.mapContainer}>
          {visible ? (
            <WebView<{}>
              ref={webViewRef}
              originWhitelist={['*']}
              source={{ html }}
              onMessage={handleMessage}
              javaScriptEnabled
              domStorageEnabled
              scrollEnabled={false}
              bounces={false}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              style={styles.webview}
            />
          ) : null}

          {!ready ? (
            <View
              style={[styles.loadingMask, { backgroundColor: colors.surface }]}
              pointerEvents="none"
            >
              <ActivityIndicator size="small" color={colors.text} />
            </View>
          ) : null}

          {/* Tam merkez hedef pini (dokunmaları haritaya geçirir) */}
          <View style={styles.centerPinOverlay} pointerEvents="none">
            <View style={styles.pinAnchor}>
              <View
                style={[
                  styles.pinHead,
                  {
                    backgroundColor: pinColor,
                    transform: [{ translateY: isMoving ? -8 : 0 }],
                  },
                ]}
              >
                <View style={styles.pinInnerDot} />
              </View>
              <View
                style={[
                  styles.pinStem,
                  {
                    backgroundColor: pinColor,
                    transform: [{ translateY: isMoving ? -8 : 0 }],
                  },
                ]}
              />
              <View
                style={[
                  styles.pinGroundShadow,
                  {
                    opacity: isMoving ? 0.25 : 0.45,
                    transform: [{ scale: isMoving ? 0.75 : 1 }],
                  },
                ]}
              />
            </View>
          </View>

          {/* Sağ tarafta Zoom ve GPS kontrolleri */}
          <View style={styles.rightControls}>
            <View
              style={[
                styles.zoomStack,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Pressable
                style={[styles.zoomBtn, { borderBottomColor: colors.borderLight }]}
                onPress={() => handleZoom(1)}
              >
                <Ionicons name="add" size={20} color={colors.text} />
              </Pressable>
              <Pressable style={styles.zoomBtn} onPress={() => handleZoom(-1)}>
                <Ionicons name="remove" size={20} color={colors.text} />
              </Pressable>
            </View>

            <Pressable
              style={[
                styles.gpsFab,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
              onPress={handleLocateMe}
              disabled={locating}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Ionicons name="locate" size={20} color={colors.text} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Alt Onay Paneli */}
        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.footerWrap,
            { backgroundColor: colors.background, borderTopColor: colors.borderLight },
          ]}
        >
          <View style={styles.footer}>
            <View style={styles.coordInfoRow}>
              <View style={[styles.pinDotBadge, { backgroundColor: pinColor }]} />
              <View style={styles.addressCol}>
                <Text style={[styles.addressText, { color: colors.text }]} numberOfLines={2}>
                  {isMoving
                    ? 'Konum belirleniyor...'
                    : resolvingAddress && !resolvedLabel
                      ? 'Adres çözülüyor...'
                      : resolvedLabel || 'Seçilen nokta'}
                </Text>
                <Text style={[styles.coordsMono, { color: colors.textMuted }]}>
                  {coordsText}
                </Text>
              </View>
            </View>

            <Pressable
              style={[
                styles.confirmBtn,
                { backgroundColor: colors.primary },
                isMoving && styles.confirmBtnDim,
              ]}
              onPress={handleConfirm}
              disabled={isMoving}
            >
              <Ionicons name="checkmark" size={18} color={colors.primaryOnPrimary} />
              <Text style={[styles.confirmText, { color: colors.primaryOnPrimary }]}>
                Bu Konumu Onayla
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerWrap: {
    borderBottomWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: 10,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11,
    marginTop: 1,
  },
  styleToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  styleToggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingMask: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPinOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinAnchor: {
    alignItems: 'center',
    // Shift upward by half of the pin height so the bottom ground dot lands on the exact center pixel
    marginBottom: 40,
  },
  pinHead: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  pinInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  pinStem: {
    width: 3,
    height: 12,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: -2,
  },
  pinGroundShadow: {
    width: 12,
    height: 5,
    borderRadius: 6,
    backgroundColor: '#000000',
    marginTop: -1,
  },
  rightControls: {
    position: 'absolute',
    right: 16,
    bottom: 18,
    gap: 10,
    alignItems: 'center',
  },
  zoomStack: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  zoomBtn: {
    width: 42,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  gpsFab: {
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
  footerWrap: {
    borderTopWidth: 1,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 14,
  },
  coordInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pinDotBadge: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  addressCol: {
    flex: 1,
    gap: 3,
  },
  addressText: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  coordsMono: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  confirmBtn: {
    height: 50,
    borderRadius: RADIUS.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmBtnDim: {
    opacity: 0.6,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
