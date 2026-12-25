export interface MapMarkerPayload {
  id: string;
  title: string;
  type: 'lost' | 'found';
  status: 'open' | 'resolved';
  isUrgent: boolean;
  latitude: number;
  longitude: number;
}

export interface MapStatePayload {
  markers: MapMarkerPayload[];
  selectedId: string | null;
  userCoords: { latitude: number; longitude: number } | null;
  isDark: boolean;
  interactive: boolean;
  fitBounds?: boolean;
  focusCoords?: { latitude: number; longitude: number; zoom?: number } | null;
}

export function buildLeafletMapHtml(initialPayload: MapStatePayload): string {
  const safeJson = JSON.stringify(initialPayload).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: ${initialPayload.isDark ? '#09090B' : '#F4F4F6'}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .leaflet-control-attribution {
      font-size: 9px !important;
      opacity: 0.65;
      background: rgba(0, 0, 0, 0.35) !important;
      color: #D4D4D8 !important;
      border-top-left-radius: 6px;
      padding: 1px 5px !important;
    }
    .leaflet-control-attribution a { color: #E4E4E7 !important; }
    .kb-pin-wrap { position: relative; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; }
    .kb-pin {
      width: 24px;
      height: 24px;
      border-radius: 50% 50% 50% 4px;
      transform: rotate(-45deg);
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.38);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.16s ease, box-shadow 0.16s ease;
    }
    .kb-pin-inner {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #FFFFFF;
      transform: rotate(45deg);
    }
    .kb-pin-wrap.selected .kb-pin {
      transform: rotate(-45deg) scale(1.32);
      border-width: 3px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.55);
    }
    .kb-pulse {
      position: absolute;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgba(225, 29, 72, 0.32);
      animation: kbPulse 1.8s infinite ease-out;
      pointer-events: none;
    }
    @keyframes kbPulse {
      0% { transform: scale(0.65); opacity: 0.9; }
      100% { transform: scale(1.75); opacity: 0; }
    }
    .kb-user-wrap { position: relative; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; }
    .kb-user-ring {
      position: absolute;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: rgba(59, 130, 246, 0.25);
      animation: kbPulse 2.2s infinite ease-out;
    }
    .kb-user-dot {
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #111111;
      border: 3px solid #FFFFFF;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
      z-index: 2;
    }
    .dark .kb-user-dot {
      background: #FFFFFF;
      border-color: #09090B;
    }
  </style>
</head>
<body class="${initialPayload.isDark ? 'dark' : ''}">
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var state = ${safeJson};
      var DEFAULT_CENTER = [39.9255, 32.8663];
      var DEFAULT_ZOOM = 6;

      function post(msg) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(msg));
        }
      }

      if (typeof L === 'undefined') {
        post({ type: 'error', message: 'Harita kütüphanesi yüklenemedi.' });
        return;
      }

      var map = L.map('map', {
        zoomControl: false,
        attributionControl: true,
        dragging: state.interactive,
        touchZoom: state.interactive,
        scrollWheelZoom: state.interactive,
        doubleClickZoom: state.interactive,
        boxZoom: false,
        keyboard: false,
      }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

      var tileLayer = null;
      var currentDark = null;

      function setThemeTiles(isDark) {
        if (currentDark === isDark && tileLayer) return;
        currentDark = isDark;
        document.body.className = isDark ? 'dark' : '';
        document.documentElement.style.background = isDark ? '#09090B' : '#F4F4F6';
        if (tileLayer) {
          map.removeLayer(tileLayer);
        }
        var url = isDark
          ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
          : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

        tileLayer = L.tileLayer(url, {
          subdomains: 'abcd',
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap &copy; CARTO',
        });
        tileLayer.addTo(map);
      }

      var markersLayer = L.layerGroup().addTo(map);
      var userLayer = L.layerGroup().addTo(map);

      function getPinColor(m) {
        if (m.status === 'resolved') return '#71717A';
        return m.type === 'lost' ? '#E11D48' : '#10B981';
      }

      function renderMarkers(payload, shouldFit) {
        markersLayer.clearLayers();
        var bounds = [];

        (payload.markers || []).forEach(function (m) {
          var isSel = payload.selectedId === m.id;
          var color = getPinColor(m);
          var pulseHtml = (m.isUrgent && m.status === 'open') ? '<div class="kb-pulse"></div>' : '';
          var html =
            '<div class="kb-pin-wrap ' + (isSel ? 'selected' : '') + '">' +
              pulseHtml +
              '<div class="kb-pin" style="background:' + color + ';">' +
                '<div class="kb-pin-inner"></div>' +
              '</div>' +
            '</div>';

          var icon = L.divIcon({
            className: '',
            html: html,
            iconSize: [34, 34],
            iconAnchor: [17, 30],
          });

          var marker = L.marker([m.latitude, m.longitude], {
            icon: icon,
            zIndexOffset: isSel ? 1000 : (m.isUrgent ? 500 : 100),
          });

          if (payload.interactive) {
            marker.on('click', function (ev) {
              L.DomEvent.stopPropagation(ev);
              post({ type: 'select', itemId: m.id });
            });
          }

          marker.addTo(markersLayer);
          bounds.push([m.latitude, m.longitude]);
        });

        userLayer.clearLayers();
        if (payload.userCoords) {
          var uIcon = L.divIcon({
            className: '',
            html: '<div class="kb-user-wrap"><div class="kb-user-ring"></div><div class="kb-user-dot"></div></div>',
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });
          L.marker([payload.userCoords.latitude, payload.userCoords.longitude], {
            icon: uIcon,
            interactive: false,
            zIndexOffset: 900,
          }).addTo(userLayer);
        }

        if (payload.focusCoords) {
          map.setView(
            [payload.focusCoords.latitude, payload.focusCoords.longitude],
            payload.focusCoords.zoom || 16,
            { animate: true }
          );
          return;
        }

        if (shouldFit) {
          if (bounds.length === 1) {
            map.setView(bounds[0], 16, { animate: false });
          } else if (bounds.length > 1) {
            map.fitBounds(bounds, { padding: [46, 46], maxZoom: 16, animate: true });
          } else if (payload.userCoords) {
            map.setView([payload.userCoords.latitude, payload.userCoords.longitude], 15, { animate: true });
          }
        }
      }

      map.on('click', function () {
        if (state.interactive) {
          post({ type: 'clear' });
        }
      });

      setThemeTiles(state.isDark);
      renderMarkers(state, true);

      window.updateMapData = function (nextPayload) {
        state = nextPayload;
        setThemeTiles(state.isDark);
        renderMarkers(state, Boolean(state.fitBounds));
      };

      window.focusLocation = function (lat, lng, zoom) {
        map.setView([lat, lng], zoom || 16, { animate: true });
      };

      post({ type: 'ready' });
    })();
  </script>
</body>
</html>`;
}
