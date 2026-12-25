import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

const APP_LOGO = require('../../assets/icon.png');

interface SplashScreenProps {
  ready: boolean;
  onFinish: () => void;
}

export function SplashScreen({ ready, onFinish }: SplashScreenProps) {
  const logoScale = useRef(new Animated.Value(0.88)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const wordOpacity = useRef(new Animated.Value(0)).current;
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
      duration: 280,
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
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.timing(wordOpacity, {
          toValue: 1,
          duration: 360,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const timer = setTimeout(() => {
      minTimeDone.current = true;
      tryFinish();
    }, 1150);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.overlay, { opacity: containerOpacity }]}>
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.logoBox,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image source={APP_LOGO} style={styles.logoImg} resizeMode="cover" />
        </Animated.View>

        <Animated.Text style={[styles.brand, { opacity: wordOpacity }]}>
          KampüsBul
        </Animated.Text>
      </View>

      <Animated.Text style={[styles.foot, { opacity: wordOpacity }]}>
        KAMPÜS KAYIP &amp; BULUNAN AĞI
      </Animated.Text>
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
    backgroundColor: '#000000',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 56,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  logoBox: {
    width: 84,
    height: 84,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#232327',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  foot: {
    fontSize: 11,
    fontWeight: '600',
    color: '#52525B',
    letterSpacing: 1.6,
  },
});
