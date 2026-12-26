import React, { useMemo, useState } from 'react';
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
import { useEngagement } from '../context/EngagementContext';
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
  type LostFoundItem,
  type PickedImage,
} from '../types/item';
import { formatCoords } from '../utils/formatters';
import { CampusMapView } from './CampusMapView';
import { LocationPickerModal, type PickedMapLocation } from './LocationPickerModal';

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
  const { userCoords } = useEngagement();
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
  const [pickerOpen, setPickerOpen] = useState(false);
  const [mapFocusSeq, setMapFocusSeq] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const previewUri = pickedImage?.uri ?? (!removeExistingImage ? existingImageUrl : null);
  const coordsLabel = formatCoords(latitude, longitude);

  const previewMapItems = useMemo<LostFoundItem[]>(() => {
    if (latitude == null || longitude == null) return [];
    return [
      {
        id: 'draft-preview',
        user_id: 'draft',
        owner_name: '',
        owner_email: null,
        type,
        status,
        title: title.trim() || 'Seçilen Konum',
        category,
        description: '',
        location_name: locationName || 'Seçilen Konum',
        latitude,
        longitude,
        image_url: null,
        image_path: null,
        contact_info: '',
        is_urgent: isUrgent,
        reward_note: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }, [latitude, longitude, type, status, title, category, locationName, isUrgent]);

  const previewFocusRequest = useMemo(() => {
    if (latitude == null || longitude == null) return null;
    return {
      latitude,
      longitude,
      zoom: 17,
      seq: mapFocusSeq,
    };
  }, [latitude, longitude, mapFocusSeq]);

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
      setMapFocusSeq((n) => n + 1);
    } catch (err) {
      Alert.alert(
        'Konum Alınamadı',
        err instanceof Error ? err.message : 'Cihaz konumu alınırken bir sorun oluştu.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleMapPicked = (picked: PickedMapLocation) => {
    setLatitude(picked.latitude);
    setLongitude(picked.longitude);
    setLocationName(picked.label);
    setMapFocusSeq((n) => n + 1);
    setPickerOpen(false);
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

        {/* Konum & Haritadan Seç / GPS */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>Konum</Text>

          <TextInput
            style={inputStyle}
            placeholder="Örn: Mühendislik B Blok, Kütüphane"
            placeholderTextColor={colors.textMuted}
            value={locationName}
            onChangeText={setLocationName}
            maxLength={140}
          />

          <View style={styles.locationBtnRow}>
            <Pressable
              style={[
                styles.locationActionBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleGetLocation}
              disabled={locating}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Ionicons name="locate-outline" size={18} color={colors.text} />
              )}
              <Text style={[styles.locationActionText, { color: colors.text }]}>
                {locating ? 'Alınıyor...' : 'GPS ile Al'}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.locationActionBtn,
                {
                  backgroundColor: coordsLabel ? colors.primary : colors.surface,
                  borderColor: coordsLabel ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setPickerOpen(true)}
            >
              <Ionicons
                name="map-outline"
                size={18}
                color={coordsLabel ? colors.primaryOnPrimary : colors.text}
              />
              <Text
                style={[
                  styles.locationActionText,
                  { color: coordsLabel ? colors.primaryOnPrimary : colors.text },
                ]}
              >
                {coordsLabel ? 'Haritada Düzenle' : 'Haritadan Seç'}
              </Text>
            </Pressable>
          </View>

          {coordsLabel && latitude != null && longitude != null ? (
            <View style={styles.mapPreviewBlock}>
              <View
                style={[
                  styles.mapPreviewWrap,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                ]}
              >
                <CampusMapView
                  items={previewMapItems}
                  interactive={false}
                  focusRequest={previewFocusRequest}
                />
                <Pressable
                  style={StyleSheet.absoluteFill}
                  onPress={() => setPickerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Haritadan konumu düzenle"
                >
                  <View
                    style={[
                      styles.mapPreviewBadge,
                      { backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  >
                    <Ionicons
                      name="pin"
                      size={12}
                      color={type === 'found' ? colors.found : colors.lost}
                    />
                    <Text style={[styles.mapPreviewBadgeText, { color: colors.text }]}>
                      Konumu değiştir
                    </Text>
                  </View>
                </Pressable>
              </View>

              <View style={styles.coordsRow}>
                <Ionicons name="checkmark-circle" size={14} color={colors.found} />
                <Text style={[styles.coordsText, { color: colors.textSecondary }]}>
                  Tam konum: {coordsLabel}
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
            </View>
          ) : (
            <Text style={[styles.locationHint, { color: colors.textMuted }]}>
              Haritadan tam nokta seçerek eşyanın kampüs haritasında görünmesini sağla.
            </Text>
          )}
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

      <LocationPickerModal
        visible={pickerOpen}
        itemType={type}
        initialCoords={
          latitude != null && longitude != null ? { latitude, longitude } : null
        }
        userCoords={userCoords}
        onClose={() => setPickerOpen(false)}
        onConfirm={handleMapPicked}
      />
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
  label: {
    fontSize: 13,
    fontWeight: '700',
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
    fontVariant: ['tabular-nums'],
  },
  clearCoords: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  locationBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  locationActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  locationActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  locationHint: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  mapPreviewBlock: {
    marginTop: 10,
  },
  mapPreviewWrap: {
    height: 152,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  mapPreviewBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  mapPreviewBadgeText: {
    fontSize: 11,
    fontWeight: '700',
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
