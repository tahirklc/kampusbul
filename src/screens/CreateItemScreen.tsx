import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ItemForm, type ItemFormValues } from '../components/ItemForm';
import { useAuth } from '../context/AuthContext';
import { useItems } from '../context/ItemsContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';

type CreateNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'CreateTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function CreateItemScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<CreateNavProp>();
  const { colors, gradients } = useTheme();
  const { user } = useAuth();
  const { addItem } = useItems();

  const handleCreate = async (values: ItemFormValues) => {
    const created = await addItem(
      {
        type: values.type,
        title: values.title,
        category: values.category,
        description: values.description,
        location_name: values.location_name,
        latitude: values.latitude,
        longitude: values.longitude,
        contact_info: values.contact_info,
        is_urgent: values.is_urgent,
        reward_note: values.reward_note,
      },
      values.pickedImage
    );

    Alert.alert('İlan Yayınlandı', 'İlanınız kampüs akışına başarıyla eklendi.', [
      {
        text: 'İlanı Gör',
        onPress: () => navigation.navigate('ItemDetail', { itemId: created.id }),
      },
      {
        text: 'Keşfete Dön',
        onPress: () => navigation.navigate('HomeTab'),
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 14 }]}
      >
        <Text style={styles.headerTitle}>Yeni İlan Oluştur</Text>
        <Text style={styles.headerSub}>
          Fotoğraf çek, GPS konumunu ve acil/ödül notunu ekleyip paylaş
        </Text>
      </LinearGradient>

      {!user ? (
        <ScrollView
          contentContainerStyle={styles.gateContainer}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.gateCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.gateIconOuter, { backgroundColor: colors.primarySoft }]}>
              <LinearGradient colors={gradients.primaryBtn} style={styles.gateIconInner}>
                <Ionicons name="lock-closed" size={30} color="#FFFFFF" />
              </LinearGradient>
            </View>

            <Text style={[styles.gateTitle, { color: colors.text }]}>
              İlan Eklemek İçin Giriş Yap
            </Text>
            <Text style={[styles.gateDesc, { color: colors.textSecondary }]}>
              Kampüs ilanlarını herkes serbestçe inceleyebilir; ancak yeni kayıp/bulunan ilanı
              eklemek ve ilanın sahibi olarak düzenleyebilmek için giriş yapmalısın.
            </Text>

            <View style={[styles.benefitList, { backgroundColor: colors.background }]}>
              <View style={styles.benefitRow}>
                <Ionicons name="camera-outline" size={18} color={colors.primary} />
                <Text style={[styles.benefitText, { color: colors.text }]}>
                  Kamera veya galeriden eşya fotoğrafı yükle
                </Text>
              </View>
              <View style={styles.benefitRow}>
                <Ionicons name="navigate-outline" size={18} color={colors.foundText} />
                <Text style={[styles.benefitText, { color: colors.text }]}>
                  GPS ile kampüs konumunu otomatik işaretle
                </Text>
              </View>
              <View style={styles.benefitRow}>
                <Ionicons name="trophy-outline" size={18} color={colors.resolvedText} />
                <Text style={[styles.benefitText, { color: colors.text }]}>
                  Katkı puanı ve Kampüs Kahramanı rozeti kazan
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.primaryBtnWrap}
              onPress={() =>
                navigation.navigate('Auth', {
                  initialMode: 'login',
                  reason: 'Yeni ilan eklemek için hesabınıza giriş yapın.',
                  redirectToTab: 'CreateTab',
                })
              }
            >
              <LinearGradient
                colors={gradients.primaryBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Giriş Yap</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={[styles.secondaryBtn, { backgroundColor: colors.primarySoft }]}
              onPress={() =>
                navigation.navigate('Auth', {
                  initialMode: 'register',
                  reason: 'Hemen ücretsiz öğrenci hesabı oluşturup ilanını paylaş.',
                  redirectToTab: 'CreateTab',
                })
              }
            >
              <Ionicons name="person-add-outline" size={18} color={colors.primaryDark} />
              <Text style={[styles.secondaryBtnText, { color: colors.primaryDark }]}>
                Yeni Hesap Oluştur
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <ItemForm
          mode="create"
          initialValues={{
            contact_info: user.email ?? '',
          }}
          submitLabel="İlanı Yayınla"
          onSubmit={handleCreate}
          resetOnSuccess
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: 20,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: '#DBEAFE',
    marginTop: 3,
  },
  gateContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  gateCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    borderWidth: 1,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  gateIconOuter: {
    width: 78,
    height: 78,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  gateIconInner: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateTitle: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  gateDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  benefitList: {
    width: '100%',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: 12,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtnWrap: {
    width: '100%',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
