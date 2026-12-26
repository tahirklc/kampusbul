import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTheme } from '../context/ThemeContext';
import type { LostFoundItem } from '../types/item';
import type { Coordinates } from '../utils/geo';
import {
  buildLeafletMapHtml,
  type MapMarkerPayload,
  type MapStatePayload,
  type MapTileStyle,
} from '../utils/leafletHtml';

interface CampusMapViewProps {
  items: LostFoundItem[];
  selectedId?: string | null;
  userCoords?: Coordinates | null;
  interactive?: boolean;
  mapStyle?: MapTileStyle;
  fitSignal?: number;
  focusRequest?: { latitude: number; longitude: number; zoom?: number; seq: number } | null;
  onSelectItem?: (itemId: string) => void;
  onClearSelection?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function CampusMapView({
  items,
  selectedId = null,
  userCoords = null,
  interactive = true,
  mapStyle = 'street',
  fitSignal = 0,
  focusRequest = null,
  onSelectItem,
  onClearSelection,
  style,
}: CampusMapViewProps) {
  const { colors, isDark } = useTheme();
  const webViewRef = useRef<WebView<{}>>(null);
  const [ready, setReady] = useState(false);

  const markers = useMemo<MapMarkerPayload[]>(
    () =>
      items
        .filter((item) => item.latitude != null && item.longitude != null)
        .map((item) => ({
          id: item.id,
          title: item.title,
          type: item.type,
          status: item.status,
          isUrgent: Boolean(item.is_urgent),
          latitude: item.latitude as number,
          longitude: item.longitude as number,
        })),
    [items]
  );

  // Build HTML only once on mount so WebView never flickers/reloads on filter changes
  const initialHtml = useMemo(
    () =>
      buildLeafletMapHtml({
        markers,
        selectedId,
        userCoords,
        isDark,
        interactive,
        mapStyle,
        fitBounds: true,
        focusCoords: focusRequest
          ? {
              latitude: focusRequest.latitude,
              longitude: focusRequest.longitude,
              zoom: focusRequest.zoom,
            }
          : null,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const prevFitSignalRef = useRef(fitSignal);
  const prevFocusSeqRef = useRef(focusRequest?.seq ?? 0);

  useEffect(() => {
    if (!ready) return;

    const shouldFit = fitSignal !== prevFitSignalRef.current;
    prevFitSignalRef.current = fitSignal;

    const hasNewFocus = Boolean(focusRequest && focusRequest.seq !== prevFocusSeqRef.current);
    if (focusRequest) {
      prevFocusSeqRef.current = focusRequest.seq;
    }

    const payload: MapStatePayload = {
      markers,
      selectedId,
      userCoords,
      isDark,
      interactive,
      mapStyle,
      fitBounds: shouldFit,
      focusCoords: hasNewFocus && focusRequest
        ? {
            latitude: focusRequest.latitude,
            longitude: focusRequest.longitude,
            zoom: focusRequest.zoom,
          }
        : null,
    };

    const script = `window.updateMapData && window.updateMapData(${JSON.stringify(payload)}); true;`;
    webViewRef.current?.injectJavaScript(script);
  }, [ready, markers, selectedId, userCoords, isDark, interactive, mapStyle, fitSignal, focusRequest]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: string;
        itemId?: string;
      };
      if (msg.type === 'ready') {
        setReady(true);
      } else if (msg.type === 'select' && msg.itemId) {
        onSelectItem?.(msg.itemId);
      } else if (msg.type === 'clear') {
        onClearSelection?.();
      }
    } catch {
      // ignore malformed messages
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }, style]}>
      <WebView<{}>
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: initialHtml }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={styles.webview}
      />

      {!ready ? (
        <View
          style={[styles.loadingMask, { backgroundColor: colors.surface }]}
          pointerEvents="none"
        >
          <ActivityIndicator size="small" color={colors.text} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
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
});
