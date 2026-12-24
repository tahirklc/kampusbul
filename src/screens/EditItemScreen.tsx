import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ItemForm, type ItemFormValues } from '../components/ItemForm';
import { useItems } from '../context/ItemsContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';
import { SPACING } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'EditItem'>;

export function EditItemScreen({ route, navigation }: Props) {
  const { itemId } = route.params;
  const { colors } = useTheme();
  const { getItemById, editItem } = useItems();

  const item = getItemById(itemId);

  if (!item) {
    return (
      <View style={[styles.emptyWrap, { backgroundColor: colors.background }]}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Düzenlenecek ilan bulunamadı.
        </Text>
      </View>
    );
  }

  const handleUpdate = async (values: ItemFormValues) => {
    await editItem(
      item,
      {
        type: values.type,
        status: values.status,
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
      values.pickedImage,
      values.removeExistingImage
    );

    Alert.alert('Güncellendi', 'İlan bilgileriniz başarıyla kaydedildi.', [
      {
        text: 'Tamam',
        onPress: () => navigation.goBack(),
      },
    ]);
  };

  return (
    <ItemForm
      mode="edit"
      initialValues={{
        type: item.type,
        status: item.status,
        title: item.title,
        category: item.category,
        description: item.description,
        location_name: item.location_name,
        latitude: item.latitude,
        longitude: item.longitude,
        contact_info: item.contact_info,
        is_urgent: item.is_urgent,
        reward_note: item.reward_note,
        image_url: item.image_url,
      }}
      submitLabel="Değişiklikleri Kaydet"
      onSubmit={handleUpdate}
    />
  );
}

const styles = StyleSheet.create({
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
