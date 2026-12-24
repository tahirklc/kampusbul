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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../theme/theme';

const APP_LOGO = require('../../assets/icon.png');

interface OnboardingSlide {
  id: string;
  step: string;
  badge: string;
  title: string;
  description: string;
  gradient: readonly [string, string, string];
  accent: string;
  icon: keyof typeof Ionicons.glyphMap;
  highlights: { icon: keyof typeof Ionicons.glyphMap; text: string }[];
  previewTitle: string;
  previewMeta: string;
  previewTag: string;
  previewTagBg: string;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'discover',
    step: '01 / 03',
    badge: 'Kampüs İlan Ağı',
    title: 'Kaybolan Eşyaları\nAnında Keşfet',
    description:
      'Kütüphane, fakülte veya yemekhanede kaybolan ve bulunan tüm eşyaları giriş yapmadan bile canlı akışta incele.',
    gradient: ['#050507', '#121216', '#222229'],
    accent: '#E4E4E7',
    icon: 'compass',
    highlights: [
      { icon: 'flash-outline', text: 'Gerçek zamanlı kampüs ilanları' },
      { icon: 'eye-outline', text: 'Üyeliksiz serbest gezinme' },
    ],
    previewTitle: 'Siyah AirPods Pro Kutusu',
    previewMeta: 'Merkez Kütüphane • 2. Kat',
    previewTag: 'Bulunan',
    previewTagBg: '#10B981',
  },
  {
    id: 'capture',
    step: '02 / 03',
    badge: 'Kamera & GPS Konum',
    title: 'Fotoğraf Çek,\nKonumunu İşaretle',
    description:
      'Kamerayla anında eşyanın fotoğrafını çek veya galeriden seç; cihaz GPS konumunu tek dokunuşla ilana ekle.',
    gradient: ['#060A09', '#111917', '#1C2A25'],
    accent: '#6EE7B7',
    icon: 'camera',
    highlights: [
      { icon: 'images-outline', text: 'Kamera & galeri desteği' },
      { icon: 'navigate-outline', text: 'Otomatik GPS & Google Haritalar' },
    ],
    previewTitle: 'Mühendislik Fakültesi B Blok',
    previewMeta: 'GPS: 41.02560, 29.01520',
    previewTag: 'GPS Aktif',
    previewTagBg: '#10B981',
  },
  {
    id: 'filter',
    step: '03 / 03',
    badge: 'Akıllı Filtre & Yönetim',
    title: 'Hızlıca Filtrele,\nGüvenle Teslim Et',
    description:
      'Kategori, durum, fotoğraf ve GPS filtreleriyle aradığını saniyeler içinde bul; hesabınla kendi ilanlarını yönet.',
    gradient: ['#08070B', '#16141C', '#26222E'],
    accent: '#D4D4D8',
    icon: 'shield-checkmark',
    highlights: [
      { icon: 'options-outline', text: 'Gelişmiş arama & sıralama' },
      { icon: 'checkmark-done-outline', text: 'Tek dokunuşla "Teslim Edildi"' },
    ],
    previewTitle: 'Öğrenci Kimlik Kartı',
    previewMeta: 'Sahibine ulaştırıldı',
    previewTag: 'Teslim Edildi',
    previewTagBg: '#F59E0B',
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

  const currentSlide = SLIDES[activeIndex];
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
      <LinearGradient
        colors={currentSlide.gradient}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Dekoratif ışık halkaları */}
      <View style={styles.orbTop} />
      <View style={styles.orbBottom} />

      {/* Üst Bar: Marka + Adım Göstergesi */}
      <View style={[styles.topBar, { paddingTop: insets.top + 14 }]}>
        <View style={styles.brandChip}>
          <Image source={APP_LOGO} style={styles.brandChipLogo} resizeMode="cover" />
          <Text style={styles.brandChipText}>KampüsBul</Text>
        </View>

        <View style={styles.stepPill}>
          <Text style={styles.stepPillText}>{currentSlide.step}</Text>
        </View>
      </View>

      {/* Kaydırılabilir 3 Tanıtım Ekranı */}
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
            {/* Görsel Vitrin Kartı */}
            <View style={styles.visualStage}>
              <View style={styles.glassOuter}>
                <View style={[styles.iconHalo, { borderColor: `${item.accent}66` }]}>
                  <View style={[styles.iconCore, { backgroundColor: `${item.accent}2B` }]}>
                    <Ionicons name={item.icon} size={52} color={COLORS.white} />
                  </View>
                </View>

                {/* Mini Canlı Önizleme Kartı */}
                <View style={styles.previewCard}>
                  <View style={styles.previewCardTop}>
                    <View style={[styles.previewTag, { backgroundColor: item.previewTagBg }]}>
                      <Text style={styles.previewTagText}>{item.previewTag}</Text>
                    </View>
                    <Text style={styles.previewStep}>{item.step}</Text>
                  </View>
                  <Text style={styles.previewTitle}>{item.previewTitle}</Text>
                  <View style={styles.previewMetaRow}>
                    <Ionicons name="location-outline" size={13} color="#CBD5E1" />
                    <Text style={styles.previewMeta}>{item.previewMeta}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Başlık & Açıklama */}
            <View style={styles.copyBlock}>
              <View style={styles.badgePill}>
                <View style={[styles.badgeDot, { backgroundColor: item.accent }]} />
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>

              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>

              <View style={styles.highlightsWrap}>
                {item.highlights.map((h) => (
                  <View key={h.text} style={styles.highlightRow}>
                    <View style={styles.highlightIcon}>
                      <Ionicons name={h.icon} size={15} color={item.accent} />
                    </View>
                    <Text style={styles.highlightText}>{h.text}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      />

      {/* Alt Kontroller: Nokta Göstergesi + Aksiyon Butonu */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 18) + 12 }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, idx) => {
            const inputRange = [(idx - 1) * width, idx * width, (idx + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.35, 1, 0.35],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={slide.id}
                style={[styles.dot, { width: dotWidth, opacity: dotOpacity }]}
              />
            );
          })}
        </View>

        {isLast ? (
          <>
            <Pressable
              style={({ pressed }) => [styles.ctaBtn, pressed && styles.ctaBtnPressed]}
              onPress={handleNext}
            >
              <Text style={styles.ctaText}>Keşfetmeye Başla</Text>
              <Ionicons name="rocket-outline" size={19} color={COLORS.darkBg} />
            </Pressable>

            <Pressable style={styles.authShortcut} onPress={() => onComplete(true)}>
              <Text style={styles.authShortcutText}>
                Hemen ilan eklemek ister misin?{' '}
                <Text style={styles.authShortcutBold}>Giriş Yap / Kayıt Ol</Text>
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.actionRow}>
              <Pressable
                style={({ pressed }) => [styles.skipBottomBtn, pressed && styles.ctaBtnPressed]}
                onPress={() => onComplete(false)}
              >
                <Text style={styles.skipBottomText}>Atla</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.ctaBtn,
                  styles.nextBtnFlex,
                  pressed && styles.ctaBtnPressed,
                ]}
                onPress={handleNext}
              >
                <Text style={styles.ctaText}>İleri</Text>
                <Ionicons name="arrow-forward" size={19} color={COLORS.darkBg} />
              </Pressable>
            </View>
            <View style={styles.authShortcutSpacer} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.darkBg,
  },
  orbTop: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  orbBottom: {
    position: 'absolute',
    bottom: -100,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.sm,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingLeft: 6,
    paddingRight: 13,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  brandChipLogo: {
    width: 24,
    height: 24,
    borderRadius: 7,
  },
  brandChipText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  stepPillText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  slide: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'center',
  },
  visualStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  glassOuter: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: RADIUS.xxl,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: 20,
  },
  iconHalo: {
    width: 112,
    height: 112,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  iconCore: {
    width: 84,
    height: 84,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCard: {
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 6,
  },
  previewCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  previewTagText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  previewStep: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 11,
    fontWeight: '700',
  },
  previewTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  previewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  previewMeta: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  copyBlock: {
    gap: 10,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.white,
    lineHeight: 35,
    letterSpacing: -0.6,
  },
  description: {
    fontSize: 14,
    color: 'rgba(241, 245, 249, 0.88)',
    lineHeight: 21,
  },
  highlightsWrap: {
    marginTop: 6,
    gap: 8,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  highlightIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    gap: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skipBottomBtn: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBottomText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  nextBtnFlex: {
    flex: 1,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: RADIUS.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 6,
  },
  ctaBtnPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  ctaText: {
    color: COLORS.darkBg,
    fontSize: 16,
    fontWeight: '900',
  },
  authShortcut: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  authShortcutText: {
    color: 'rgba(226, 232, 240, 0.85)',
    fontSize: 12,
    fontWeight: '500',
  },
  authShortcutBold: {
    color: COLORS.white,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  authShortcutSpacer: {
    height: 24,
  },
});
