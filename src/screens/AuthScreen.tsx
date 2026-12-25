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
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';

const APP_LOGO = require('../../assets/icon.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;
type AuthMode = 'login' | 'register';

export function AuthScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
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
            'Kayıt başarılı. E-postandaki onay bağlantısına tıkla veya Confirm email ayarını kapatıp giriş yap.'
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
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <Pressable
            style={[styles.closeBtn, { backgroundColor: colors.surface }]}
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : null)}
            hitSlop={10}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : null)}
            hitSlop={10}
          >
            <Text style={[styles.guestLink, { color: colors.textSecondary }]}>
              Misafir devam et
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Image source={APP_LOGO} style={styles.logo} resizeMode="cover" />

          <Text style={[styles.heading, { color: colors.text }]}>
            {mode === 'login' ? 'Giriş yap' : 'Hesap oluştur'}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {reason ?? 'İlan paylaşmak, kaydetmek ve yorum yazmak için devam et.'}
          </Text>

          {!isConfigured ? (
            <View style={[styles.msgBox, { backgroundColor: colors.resolvedSoft }]}>
              <Text style={[styles.msgText, { color: colors.resolvedText }]}>
                Supabase .env ayarları eksik.
              </Text>
            </View>
          ) : null}

          <View style={styles.form}>
            {mode === 'register' ? (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>Ad Soyad</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
                  placeholder="Ahmet Yılmaz"
                  placeholderTextColor={colors.textMuted}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>E-posta</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
                placeholder="ornek@universite.edu.tr"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>Şifre</Text>
              <View style={[styles.passwordWrap, { backgroundColor: colors.surface }]}>
                <TextInput
                  style={[styles.passwordInput, { color: colors.text }]}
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
              <View style={[styles.msgBox, { backgroundColor: colors.lostSoft }]}>
                <Text style={[styles.msgText, { color: colors.lostText }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={[styles.msgBox, { backgroundColor: colors.foundSoft }]}>
                <Text style={[styles.msgText, { color: colors.foundText }]}>{infoMsg}</Text>
              </View>
            ) : null}

            <Pressable
              style={[
                styles.submitBtn,
                { backgroundColor: colors.primary },
                submitting && styles.disabled,
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={colors.primaryOnPrimary} />
              ) : (
                <Text style={[styles.submitText, { color: colors.primaryOnPrimary }]}>
                  {mode === 'login' ? 'Devam Et' : 'Hesap Oluştur'}
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            style={styles.switchRow}
            onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}
          >
            <Text style={[styles.switchText, { color: colors.textSecondary }]}>
              {mode === 'login' ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? '}
              <Text style={[styles.switchBold, { color: colors.text }]}>
                {mode === 'login' ? 'Kayıt ol' : 'Giriş yap'}
              </Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestLink: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: 20,
    paddingBottom: 36,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 14,
    marginBottom: 22,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  sub: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 26,
  },
  form: {
    gap: 16,
  },
  field: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    height: 48,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    gap: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
  },
  msgBox: {
    padding: 12,
    borderRadius: RADIUS.md,
  },
  msgText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  submitBtn: {
    marginTop: 8,
    height: 52,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontSize: 15,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.55,
  },
  switchRow: {
    marginTop: 26,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 14,
  },
  switchBold: {
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});
