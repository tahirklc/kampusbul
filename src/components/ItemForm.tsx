import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import {
  capturePhotoWithCamera,
  fetchDeviceLocation,
  pickPhotoFromGallery,
} from '../services/deviceFeatures';
import { RADIUS, SPACING } from '../theme/theme';
import {
  ITEM_CATEGORIES,
  type ItemStatus,
  type ItemType,
  type PickedImage,
} from '../types/item';
import { formatCoords } from '../utils/formatters';

export interface ItemFormValues {
  type: ItemType;
  status: ItemStatus;
  title: string;
  category: string;
  description: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  contact_info: string;
  is_urgent: boolean;
  reward_note: string;
  pickedImage: PickedImage | null;
  removeExistingImage: boolean;
}

interface ItemFormProps {
  mode: 'create' | 'edit';
  initialValues?: {
    type?: ItemType;
    status?: ItemStatus;
    title?: string;
    category?: string;
    description?: string;
    location_name?: string;
    latitude?: number | null;
    longitude?: number | null;
    contact_info?: string;
    is_urgent?: boolean;
    reward_note?: string | null;
    image_url?: string | null;
  };
  submitLabel: string;
  onSubmit: (values: ItemFormValues) => Promise<void>;
  resetOnSuccess?: boolean;
}

export function ItemForm({
  mode,
  initialValues,
  submitLabel,
  onSubmit,
  resetOnSuccess = false,
}: ItemFormProps) {
  const { colors } = useTheme();
  const [type, setType] = useState<ItemType>(initialValues?.type ?? 'lost');
  const [status, setStatus] = useState<ItemStatus>(initialValues?.status ?? 'open');
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [category, setCategory] = useState(initialValues?.category ?? ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [locationName, setLocationName] = useState(initialValues?.location_name ?? '');
  const [latitude, setLatitude] = useState<number | null>(initialValues?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(initialValues?.longitude ?? null);
  const [contactInfo, setContactInfo] = useState(initialValues?.contact_info ?? '');
  const [isUrgent, setIsUrgent] = useState<boolean>(initialValues?.is_urgent ?? false);
  const [rewardNote, setRewardNote] = useState<string>(initialValues?.reward_note ?? '');

  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    initialValues?.image_url ?? null
  );
  const [pickedImage, setPickedImage] = useState<PickedImage | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const previewUri = pickedImage?.uri ?? (!removeExistingImage ? existingImageUrl : null);
  const coordsLabel = formatCoords(latitude, longitude);

  const handleCamera = async () => {
    try {
      const photo = await capturePhotoWithCamera();
      if (photo) {
        setPickedImage(photo);
        setRemoveExistingImage(false);
      }
    } catch (err) {
      Alert.alert(
        'Kamera Hatası',
        err instanceof Error ? err.message : 'Fotoğraf çekilirken bir sorun oluştu.'
      );
    }
  };

  const handleGallery = async () => {
    try {
      const photo = await pickPhotoFromGallery();
      if (photo) {
        setPickedImage(photo);
        setRemoveExistingImage(false);
      }
    } catch (err) {
      Alert.alert(
        'Galeri Hatası',
        err instanceof Error ? err.message : 'Görsel seçilirken bir sorun oluştu.'
      );
    }
  };

  const handleRemoveImage = () => {
    setPickedImage(null);
    if (existingImageUrl) {
      setRemoveExistingImage(true);
    }
  };

  const handleGetLocation = async () => {
    setLocating(true);
    try {
      const loc = await fetchDeviceLocation();
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      setLocationName(loc.label);
    } catch (err) {
      Alert.alert(
        'Konum Alınamadı',
        err instanceof Error ? err.message : 'Cihaz konumu alınırken bir sorun oluştu.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen eşya için kısa bir başlık yazın.');
      return;
    }
    if (!locationName.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen konumu yazın ya da GPS ile alın.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen kısa bir açıklama yazın.');
      return;
    }
    if (!contactInfo.trim()) {
      Alert.alert('Eksik Bilgi', 'İletişim bilgisi girin.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        type,
        status,
        title,
        category,
        description,
        location_name: locationName,
        latitude,
        longitude,
        contact_info: contactInfo,
        is_urgent: isUrgent,
        reward_note: rewardNote,
        pickedImage,
        removeExistingImage,
      });

      if (resetOnSuccess) {
        setType('lost');
        setStatus('open');
        setTitle('');
        setCategory(ITEM_CATEGORIES[0]);
        setDescription('');
        setLocationName('');
        setLatitude(null);
        setLongitude(null);
        setIsUrgent(false);
        setRewardNote('');
        setPickedImage(null);
        setExistingImageUrl(null);
        setRemoveExistingImage(false);
      }
    } catch (err) {
      Alert.alert(
        'İşlem Başarısız',
        err instanceof Error ? err.message : 'İlan kaydedilirken bir hata oluştu.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.surface, color: colors.text },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* İlan Türü Segmented Control */}
        <View style={[styles.segmented, { backgroundColor: colors.surface }]}>
          <Pressable
            style={[
              styles.segBtn,
              type === 'lost' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setType('lost')}
          >
            <Text
              style={[
                styles.segText,
                { color: type === 'lost' ? colors.primaryOnPrimary : colors.textSecondary },
              ]}
            >
              Kayıp Eşya
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.segBtn,
              type === 'found' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setType('found')}
          >
            <Text
              style={[
                styles.segText,
                { color: type === 'found' ? colors.primaryOnPrimary : colors.textSecondary },
              ]}
            >
              Bulunan Eşya
            </Text>
          </Pressable>
        </View>

        {mode === 'edit' ? (
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>İlan Durumu</Text>
            <View style={[styles.segmented, { backgroundColor: colors.surface }]}>
              <Pressable
                style={[
                  styles.segBtn,
                  status === 'open' && { backgroundColor: colors.primary },
                ]}
                onPress={() => setStatus('open')}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: status === 'open' ? colors.primaryOnPrimary : colors.textSecondary },
                  ]}
                >
                  Aktif
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.segBtn,
                  status === 'resolved' && { backgroundColor: colors.primary },
                ]}
                onPress={() => setStatus('resolved')}
              >
                <Text
                  style={[
                    styles.segText,
                    {
                      color:
                        status === 'resolved' ? colors.primaryOnPrimary : colors.textSecondary,
                    },
                  ]}
                >
                  Teslim Edildi
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Fotoğraf Alanı */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>Fotoğraf</Text>
          {previewUri ? (
            <View style={[styles.previewWrap, { backgroundColor: colors.surface }]}>
              <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="cover" />
              <Pressable style={styles.removeBtn} onPress={handleRemoveImage}>
                <Ionicons name="close" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : null}

          <View style={styles.photoRow}>
            <Pressable
              style={[
                styles.photoBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleCamera}
            >
              <Ionicons name="camera-outline" size={20} color={colors.text} />
              <Text style={[styles.photoBtnText, { color: colors.text }]}>Kamerayla Çek</Text>
            </Pressable>
            <Pressable
              style={[
                styles.photoBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleGallery}
            >
              <Ionicons name="images-outline" size={20} color={colors.text} />
              <Text style={[styles.photoBtnText, { color: colors.text }]}>Galeriden Seç</Text>
            </Pressable>
          </View>
        </View>

        {/* Başlık */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>Başlık</Text>
          <TextInput
            style={inputStyle}
            placeholder="Örn: Siyah AirPods Pro kutusu"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
            maxLength={90}
          />
        </View>

        {/* Kategori */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>Kategori</Text>
          <View style={styles.chipsWrap}>
            {ITEM_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <Pressable
                  key={cat}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? colors.primaryOnPrimary : colors.textSecondary },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Konum & GPS */}
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: colors.text }]}>Konum</Text>
            <Pressable onPress={handleGetLocation} disabled={locating} hitSlop={8}>
              <Text style={[styles.gpsLink, { color: colors.text }]}>
                {locating ? 'Konum alınıyor...' : 'GPS ile doldur'}
              </Text>
            </Pressable>
          </View>

          <TextInput
            style={inputStyle}
            placeholder="Örn: Mühendislik B Blok, Kütüphane"
            placeholderTextColor={colors.textMuted}
            value={locationName}
            onChangeText={setLocationName}
            maxLength={140}
          />

          {coordsLabel ? (
            <View style={styles.coordsRow}>
              <Ionicons name="navigate" size={13} color={colors.found} />
              <Text style={[styles.coordsText, { color: colors.textSecondary }]}>
                GPS: {coordsLabel}
              </Text>
              <Pressable
                onPress={() => {
                  setLatitude(null);
                  setLongitude(null);
                }}
                hitSlop={8}
              >
                <Text style={[styles.clearCoords, { color: colors.textMuted }]}>Kaldır</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Açıklama */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>Açıklama</Text>
          <TextInput
            style={[...inputStyle, styles.textArea]}
            placeholder="Renk, marka veya ayırt edici detaylar..."
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
          />
        </View>

        {/* İletişim */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>İletişim Bilgisi</Text>
          <TextInput
            style={inputStyle}
            placeholder="Telefon, e-posta veya Instagram"
            placeholderTextColor={colors.textMuted}
            value={contactInfo}
            onChangeText={setContactInfo}
            maxLength={120}
          />
        </View>

        {/* Ödül / Teşekkür Notu */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>Ödül / Not (İsteğe bağlı)</Text>
          <TextInput
            style={inputStyle}
            placeholder="Örn: Bulana kahve benden"
            placeholderTextColor={colors.textMuted}
            value={rewardNote}
            onChangeText={setRewardNote}
            maxLength={80}
          />
        </View>

        {/* Acil Anahtarı */}
        <View
          style={[
            styles.toggleRow,
            { borderTopColor: colors.borderLight, borderBottomColor: colors.borderLight },
          ]}
        >
          <View style={styles.toggleCopy}>
            <Text style={[styles.toggleTitle, { color: colors.text }]}>Acil olarak işaretle</Text>
            <Text style={[styles.toggleSub, { color: colors.textMuted }]}>
              Kimlik, cüzdan gibi eşyaları akışta öne çıkarır
            </Text>
          </View>
          <Switch
            value={isUrgent}
            onValueChange={setIsUrgent}
            trackColor={{ false: colors.border, true: colors.lost }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Gönder */}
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
              {submitLabel}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 48,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
  },
  field: {
    marginTop: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  gpsLink: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
    marginBottom: 8,
  },
  previewWrap: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginBottom: 10,
    position: 'relative',
  },
  previewImg: {
    width: '100%',
    height: 200,
  },
  removeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
  },
  textArea: {
    minHeight: 104,
    paddingTop: 13,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  coordsText: {
    fontSize: 12,
    flex: 1,
  },
  clearCoords: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  toggleRow: {
    marginTop: 22,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  submitBtn: {
    marginTop: 24,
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
});
