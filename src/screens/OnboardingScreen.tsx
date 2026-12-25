import React, { useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../theme/theme';

const APP_LOGO = require('../../assets/icon.png');

interface OnboardingSlide {
  id: string;
  step: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentDot: string;
  cardTitle: string;
  cardSub: string;
  cardMeta: string;
  cardStatus: string;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'discover',
    step: '1 / 3',
    eyebrow: 'CANLI AKIŞ',
    title: 'Kaybolan eşyaları\nsaniyeler içinde gör.',
    description:
      'Kütüphane, fakülte ve kafeteryalardaki tüm kayıp ve bulunan ilanlarını giriş yapmadan bile incele.',
    icon: 'search-outline',
    accentDot: '#10B981',
    cardTitle: 'Siyah AirPods Pro Kutusu',
    cardSub: 'Merkez Kütüphane · 2. Kat',
    cardMeta: '120 m · 5 dk önce',
    cardStatus: 'Bulunan',
  },
  {
    id: 'capture',
    step: '2 / 3',
    eyebrow: 'HARİTA VE GPS',
    title: 'Fotoğrafını çek,\nharitada göster.',
    description:
      'Kamerayla anında fotoğraf çek, GPS konumunu ekle ve kampüsteki tüm kayıp eşyaları canlı haritada gör.',
    icon: 'map-outline',
    accentDot: '#E11D48',
    cardTitle: 'Öğrenci Kimlik Kartı',
    cardSub: 'Mühendislik B Blok Girişi',
    cardMeta: 'GPS konumlu · Acil',
    cardStatus: 'Kayıp',
  },
  {
    id: 'connect',
    step: '3 / 3',
    eyebrow: 'BİLDİRİM VE TESLİM',
    title: 'Filtrele, yorum yaz,\nsahibine ulaştır.',
    description:
      'Favorilere ekle, ilan altında "Bu Benim / Ben Buldum" bildirimi gönder ve teslim ettiğinde rozet kazan.',
    icon: 'checkmark-done-outline',
    accentDot: '#F59E0B',
    cardTitle: 'Mavi Termos Matara',
    cardSub: 'İletişim kuruldu ve teslim edildi',
    cardMeta: '+30 Kampüs Puanı',
    cardStatus: 'Teslim',
  },
];

interface OnboardingScreenProps {
  onComplete: (openAuthAfter?: boolean) => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === SLIDES.length - 1;

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIdx = Math.round(e.nativeEvent.contentOffset.x / width);
    if (nextIdx >= 0 && nextIdx < SLIDES.length) {
      setActiveIndex(nextIdx);
    }
  };

  const handleNext = () => {
    if (isLast) {
      onComplete(false);
      return;
    }
    const nextIdx = activeIndex + 1;
    listRef.current?.scrollToOffset({ offset: nextIdx * width, animated: true });
    setActiveIndex(nextIdx);
  };

  return (
    <View style={styles.root}>
      {/* Minimalist Üst Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 14 }]}>
        <View style={styles.brandRow}>
          <Image source={APP_LOGO} style={styles.brandLogo} resizeMode="cover" />
          <Text style={styles.brandText}>KampüsBul</Text>
        </View>
        <Text style={styles.stepText}>{SLIDES[activeIndex].step}</Text>
      </View>

      {/* 3 Ekranlı Yatay Tanıtım */}
      <Animated.FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            {/* Sade Örnek İlan Kartı Çerçevesi (Papara Kart Vitrin Stili) */}
            <View style={styles.showcaseCard}>
              <View style={styles.showcaseTop}>
                <View style={styles.iconWrap}>
                  <Ionicons name={item.icon} size={22} color="#FFFFFF" />
                </View>
                <View style={styles.statusChip}>
                  <View style={[styles.statusDot, { backgroundColor: item.accentDot }]} />
                  <Text style={styles.statusChipText}>{item.cardStatus}</Text>
                </View>
              </View>

              <View style={styles.showcaseBottom}>
                <Text style={styles.cardTitle}>{item.cardTitle}</Text>
                <Text style={styles.cardSub}>{item.cardSub}</Text>
                <View style={styles.cardDivider} />
                <Text style={styles.cardMeta}>{item.cardMeta}</Text>
              </View>
            </View>

            {/* Büyük Editoryal Tipografi */}
            <View style={styles.copy}>
              <Text style={styles.eyebrow}>{item.eyebrow}</Text>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          </View>
        )}
      />

      {/* Alt Kontroller: Çizgi Göstergesi + Atla / İleri */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 18) + 10 }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, idx) => {
            const inputRange = [(idx - 1) * width, idx * width, (idx + 1) * width];
            const barWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            const barOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.28, 1, 0.28],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={slide.id}
                style={[styles.dot, { width: barWidth, opacity: barOpacity }]}
              />
            );
          })}
        </View>

        {isLast ? (
          <View style={styles.lastActions}>
            <Pressable
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              onPress={handleNext}
            >
              <Text style={styles.primaryBtnText}>Keşfetmeye Başla</Text>
            </Pressable>

            <Pressable style={styles.authLink} onPress={() => onComplete(true)}>
              <Text style={styles.authLinkText}>
                Hesabınla devam et · <Text style={styles.authLinkBold}>Giriş Yap / Kayıt Ol</Text>
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.actionRow}>
            <Pressable
              style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
              onPress={() => onComplete(false)}
            >
              <Text style={styles.skipBtnText}>Atla</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.primaryBtn, styles.nextFlex, pressed && styles.pressed]}
              onPress={handleNext}
            >
              <Text style={styles.primaryBtnText}>İleri</Text>
              <Ionicons name="arrow-forward" size={18} color="#000000" />
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogo: {
    width: 28,
    height: 28,
    borderRadius: 7,
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  stepText: {
    color: '#71717A',
    fontSize: 13,
    fontWeight: '700',
  },
  slide: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'center',
    gap: 36,
  },
  showcaseCard: {
    backgroundColor: '#111113',
    borderWidth: 1,
    borderColor: '#232327',
    borderRadius: RADIUS.xl,
    padding: 22,
    gap: 28,
  },
  showcaseTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#1C1C20',
    borderWidth: 1,
    borderColor: '#2A2A30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1C1C20',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    color: '#E4E4E7',
    fontSize: 11,
    fontWeight: '600',
  },
  showcaseBottom: {
    gap: 4,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  cardSub: {
    color: '#A1A1AA',
    fontSize: 13,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#232327',
    marginVertical: 10,
  },
  cardMeta: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: '600',
  },
  copy: {
    gap: 10,
  },
  eyebrow: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 38,
    letterSpacing: -0.9,
  },
  description: {
    color: '#A1A1AA',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    gap: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skipBtn: {
    height: 52,
    paddingHorizontal: 22,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtnText: {
    color: '#A1A1AA',
    fontSize: 15,
    fontWeight: '700',
  },
  nextFlex: {
    flex: 1,
  },
  primaryBtn: {
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '800',
  },
  lastActions: {
    gap: 12,
  },
  authLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  authLinkText: {
    color: '#71717A',
    fontSize: 13,
  },
  authLinkBold: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
