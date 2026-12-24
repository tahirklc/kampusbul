import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, GRADIENTS, RADIUS, SPACING } from '../theme/theme';

const APP_LOGO = require('../../assets/icon.png');

interface SplashScreenProps {
  ready: boolean;
  onFinish: () => void;
}

export function SplashScreen({ ready, onFinish }: SplashScreenProps) {
  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(18)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const pillsOpacity = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  const minTimeDone = useRef(false);
  const readyRef = useRef(ready);
  const finishedRef = useRef(false);

  const tryFinish = () => {
    if (finishedRef.current) return;
    if (!minTimeDone.current || !readyRef.current) return;
    finishedRef.current = true;
    Animated.timing(containerOpacity, {
      toValue: 0,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      onFinish();
    });
  };

  useEffect(() => {
    readyRef.current = ready;
    tryFinish();
  }, [ready]);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 65,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(textTranslate, {
            toValue: 0,
            duration: 480,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 480,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(420),
        Animated.timing(pillsOpacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1650,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();

    const timer = setTimeout(() => {
      minTimeDone.current = true;
      tryFinish();
    }, 1750);

    return () => clearTimeout(timer);
  }, []);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.overlay, { opacity: containerOpacity }]}>
      <LinearGradient
        colors={GRADIENTS.splash}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.gradient}
      >
        {/* Dekoratif ışık halkaları */}
        <View style={styles.orbTopRight} />
        <View style={styles.orbBottomLeft} />

        <View style={styles.centerContent}>
          <Animated.View
            style={[
              styles.logoOuter,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <View style={styles.logoInner}>
              <Image source={APP_LOGO} style={styles.logoImg} resizeMode="cover" />
            </View>
          </Animated.View>

          <Animated.View
            style={[
              styles.textGroup,
              {
                opacity: textOpacity,
                transform: [{ translateY: textTranslate }],
              },
            ]}
          >
            <Text style={styles.brandName}>KampüsBul</Text>
            <Text style={styles.tagline}>
              Kampüsün Akıllı Kayıp &amp; Bulunan Eşya Platformu
            </Text>
          </Animated.View>

          <Animated.View style={[styles.pillsRow, { opacity: pillsOpacity }]}>
            <View style={styles.pill}>
              <Ionicons name="camera-outline" size={14} color="#D4D4D8" />
              <Text style={styles.pillText}>Fotoğraflı İlan</Text>
            </View>
            <View style={styles.pill}>
              <Ionicons name="navigate-outline" size={14} color="#D4D4D8" />
              <Text style={styles.pillText}>GPS Konum</Text>
            </View>
            <View style={styles.pill}>
              <Ionicons name="flash-outline" size={14} color="#D4D4D8" />
              <Text style={styles.pillText}>Anında Paylaş</Text>
            </View>
          </Animated.View>
        </View>

        <View style={styles.bottomArea}>
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: barWidth }]} />
          </View>
          <Text style={styles.loadingText}>Kampüs ilanları hazırlanıyor...</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
  },
  gradient: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 64,
    paddingHorizontal: SPACING.xxl,
  },
  orbTopRight: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -90,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoOuter: {
    width: 108,
    height: 108,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoInner: {
    width: 88,
    height: 88,
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 10,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  textGroup: {
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: -0.8,
  },
  tagline: {
    fontSize: 14,
    color: '#A1A1AA',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
    fontWeight: '500',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  pillText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  bottomArea: {
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    width: '62%',
    height: 5,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    fontSize: 12,
    color: 'rgba(212, 212, 216, 0.8)',
    fontWeight: '600',
  },
});
