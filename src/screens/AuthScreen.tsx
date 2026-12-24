import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';

const APP_LOGO = require('../../assets/icon.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;
type AuthMode = 'login' | 'register';

export function AuthScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, gradients } = useTheme();
  const { signIn, signUp, isConfigured } = useAuth();

  const initialMode: AuthMode = route.params?.initialMode ?? 'login';
  const reason = route.params?.reason;
  const redirectToTab = route.params?.redirectToTab;

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const finishAuthNavigation = () => {
    if (redirectToTab) {
      navigation.navigate('MainTabs', { screen: redirectToTab });
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'register' && fullName.trim().length < 2) {
      setErrorMsg('Lütfen adınızı ve soyadınızı girin.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        finishAuthNavigation();
      } else {
        const result = await signUp(fullName, email, password);
        if (result.needsEmailConfirmation) {
          setInfoMsg(
            'Kayıt başarılı! E-postanızdaki onay bağlantısına tıklayın veya Supabase Auth ayarlarından "Confirm email" seçeneğini kapatıp giriş yapın.'
          );
          setMode('login');
        } else {
          finishAuthNavigation();
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'İşlem sırasında bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Üst Gradyan Başlık */}
          <LinearGradient
            colors={gradients.hero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 14 }]}
          >
            <View style={styles.heroOrb} />

            <View style={styles.topBar}>
              <View style={styles.topBrand}>
                <Image source={APP_LOGO} style={styles.topBrandLogo} resizeMode="cover" />
                <Text style={styles.topBrandText}>KampüsBul</Text>
              </View>
              <Pressable
                style={styles.closePill}
                onPress={() => (navigation.canGoBack() ? navigation.goBack() : null)}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
                <Text style={styles.closePillText}>Misafir Devam Et</Text>
              </Pressable>
            </View>

            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>
                {mode === 'login' ? 'Tekrar Hoş Geldin' : 'KampüsBul’a Katıl'}
              </Text>
              <Text style={styles.heroSub}>
                {reason ??
                  'İlan paylaşmak, fotoğraf ve GPS eklemek, kendi ilanlarını yönetmek için giriş yap.'}
              </Text>
            </View>
          </LinearGradient>

          <View style={styles.formWrapper}>
            {!isConfigured ? (
              <View
                style={[
                  styles.configWarning,
                  { backgroundColor: colors.resolvedSoft, borderColor: colors.resolved },
                ]}
              >
                <Ionicons name="warning" size={20} color={colors.resolvedText} />
                <Text style={[styles.configWarningText, { color: colors.resolvedText }]}>
                  Supabase .env ayarları eksik. Lütfen .env dosyasını doldurup yeniden başlatın.
                </Text>
              </View>
            ) : null}

            {/* Modern Form Kartı */}
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  shadowColor: colors.shadow,
                },
              ]}
            >
              <View style={[styles.tabRow, { backgroundColor: colors.surfaceMuted }]}>
                <Pressable
                  style={[
                    styles.tabBtn,
                    mode === 'login' && [styles.tabBtnActive, { backgroundColor: colors.surface }],
                  ]}
                  onPress={() => switchMode('login')}
                >
                  <Text
                    style={[
                      styles.tabText,
                      { color: mode === 'login' ? colors.primary : colors.textMuted },
                    ]}
                  >
                    Giriş Yap
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.tabBtn,
                    mode === 'register' && [
                      styles.tabBtnActive,
                      { backgroundColor: colors.surface },
                    ],
                  ]}
                  onPress={() => switchMode('register')}
                >
                  <Text
                    style={[
                      styles.tabText,
                      { color: mode === 'register' ? colors.primary : colors.textMuted },
                    ]}
                  >
                    Kayıt Ol
                  </Text>
                </Pressable>
              </View>

              {mode === 'register' ? (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>Ad Soyad</Text>
                  <View
                    style={[
                      styles.inputWrap,
                      { backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  >
                    <Ionicons name="person-outline" size={18} color={colors.textMuted} />
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="Örn: Ahmet Yılmaz"
                      placeholderTextColor={colors.textMuted}
                      value={fullName}
                      onChangeText={setFullName}
                      autoCapitalize="words"
                    />
                  </View>
                </View>
              ) : null}

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>E-posta</Text>
                <View
                  style={[
                    styles.inputWrap,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="ornek@universite.edu.tr"
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Şifre</Text>
                <View
                  style={[
                    styles.inputWrap,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="En az 6 karakter"
                    placeholderTextColor={colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={19}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>
              </View>

              {errorMsg ? (
                <View style={[styles.errorBox, { backgroundColor: colors.lostSoft }]}>
                  <Ionicons name="alert-circle" size={18} color={colors.lostText} />
                  <Text style={[styles.errorText, { color: colors.lostText }]}>{errorMsg}</Text>
                </View>
              ) : null}

              {infoMsg ? (
                <View style={[styles.infoBox, { backgroundColor: colors.foundSoft }]}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.foundText} />
                  <Text style={[styles.infoText, { color: colors.foundText }]}>{infoMsg}</Text>
                </View>
              ) : null}

              <Pressable
                style={[styles.submitOuter, submitting && styles.disabledBtn]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <LinearGradient
                  colors={gradients.primaryBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryBtn}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons
                      name={mode === 'login' ? 'log-in-outline' : 'person-add-outline'}
                      size={20}
                      color="#FFFFFF"
                    />
                  )}
                  <Text style={styles.primaryBtnText}>
                    {submitting
                      ? 'İşleniyor...'
                      : mode === 'login'
                        ? 'Giriş Yap'
                        : 'Hesap Oluştur'}
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>

            <Text style={[styles.guestNote, { color: colors.textMuted }]}>
              İlanları incelemek ve aramak için giriş yapman gerekmez; yalnızca yeni ilan
              eklemek, kaydetmek ve yorum yapmak için oturum gerekir.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 36,
  },
  hero: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: 56,
    borderBottomLeftRadius: RADIUS.xxl,
    borderBottomRightRadius: RADIUS.xxl,
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(147, 197, 253, 0.16)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  topBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  topBrandLogo: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  topBrandText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  closePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  closePillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  heroCopy: {
    gap: 6,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 13,
    color: '#DBEAFE',
    lineHeight: 20,
  },
  formWrapper: {
    paddingHorizontal: SPACING.xl,
    marginTop: -32,
  },
  configWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  configWarningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 6,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  tabBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
  },
  input: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  submitOuter: {
    marginTop: SPACING.lg,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  guestNote: {
    marginTop: SPACING.lg,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: SPACING.sm,
  },
});
