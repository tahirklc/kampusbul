import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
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
  const navigation = useNavigation<CreateNavProp>();
  const { colors } = useTheme();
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

    Alert.alert('İlan Yayınlandı', 'İlanınız akışa eklendi.', [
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
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
        <Text style={[styles.title, { color: colors.text }]}>Yeni İlan</Text>
      </View>

      {!user ? (
        <View style={styles.gate}>
          <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
            <Ionicons name="add-circle-outline" size={32} color={colors.text} />
          </View>
          <Text style={[styles.gateTitle, { color: colors.text }]}>
            İlan eklemek için giriş yap
          </Text>
          <Text style={[styles.gateSub, { color: colors.textSecondary }]}>
            İlanları herkes inceleyebilir. Fotoğraf ve GPS konumuyla yeni ilan yayınlamak için
            hesabına giriş yapman gerekir.
          </Text>

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={() =>
              navigation.navigate('Auth', {
                initialMode: 'login',
                reason: 'Yeni ilan eklemek için giriş yap.',
                redirectToTab: 'CreateTab',
              })
            }
          >
            <Text style={[styles.primaryBtnText, { color: colors.primaryOnPrimary }]}>
              Giriş Yap
            </Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryBtn, { borderColor: colors.border }]}
            onPress={() =>
              navigation.navigate('Auth', {
                initialMode: 'register',
                reason: 'Ücretsiz hesap oluşturup ilanını paylaş.',
                redirectToTab: 'CreateTab',
              })
            }
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Hesap Oluştur</Text>
          </Pressable>
        </View>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    gap: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  gateTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  gateSub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 14,
  },
  primaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
