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
import { LinearGradient } from 'expo-linear-gradient';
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
import { formatCoords, getCategoryIcon } from '../utils/formatters';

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
  const { colors, gradients } = useTheme();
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
      Alert.alert(
        'Eksik Bilgi',
        'Lütfen eşyanın kaybolduğu veya bulunduğu konumu yazın ya da GPS ile alın.'
      );
      return;
    }
    if (!description.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen eşya hakkında kısa bir açıklama yazın.');
      return;
    }
    if (!contactInfo.trim()) {
      Alert.alert('Eksik Bilgi', 'Size ulaşılabilmesi için iletişim bilgisi girin.');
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

  const inputThemed = [
    styles.input,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      color: colors.text,
    },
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
        {/* İlan Tipi */}
        <Text style={[styles.sectionLabel, { color: colors.text }]}>İlan Türü</Text>
        <View style={styles.typeRow}>
          <Pressable
            style={[
              styles.typeCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              type === 'lost' && { borderColor: colors.lost, backgroundColor: colors.lostSoft },
            ]}
            onPress={() => setType('lost')}
          >
            <Ionicons
              name="alert-circle"
              size={22}
              color={type === 'lost' ? colors.lostText : colors.textMuted}
            />
            <Text
              style={[
                styles.typeTitle,
                { color: type === 'lost' ? colors.lostText : colors.text },
              ]}
            >
              Kayıp Eşya
            </Text>
            <Text style={[styles.typeSub, { color: colors.textSecondary }]}>
              Bir eşyamı kaybettim
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.typeCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              type === 'found' && { borderColor: colors.found, backgroundColor: colors.foundSoft },
            ]}
            onPress={() => setType('found')}
          >
            <Ionicons
              name="sparkles"
              size={22}
              color={type === 'found' ? colors.foundText : colors.textMuted}
            />
            <Text
              style={[
                styles.typeTitle,
                { color: type === 'found' ? colors.foundText : colors.text },
              ]}
            >
              Bulunan Eşya
            </Text>
            <Text style={[styles.typeSub, { color: colors.textSecondary }]}>
              Kampüste eşya buldum
            </Text>
          </Pressable>
        </View>

        {/* Durum (Düzenleme Modunda) */}
        {mode === 'edit' ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>İlan Durumu</Text>
            <View style={styles.statusRow}>
              <Pressable
                style={[
                  styles.statusChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  status === 'open' && {
                    borderColor: colors.primary,
                    backgroundColor: colors.primarySoft,
                  },
                ]}
                onPress={() => setStatus('open')}
              >
                <Ionicons
                  name="radio-button-on"
                  size={16}
                  color={status === 'open' ? colors.primary : colors.textMuted}
                />
                <Text
                  style={[
                    styles.statusChipText,
                    { color: status === 'open' ? colors.primaryDark : colors.textSecondary },
                  ]}
                >
                  Aktif İlan
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.statusChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  status === 'resolved' && {
                    borderColor: colors.resolved,
                    backgroundColor: colors.resolvedSoft,
                  },
                ]}
                onPress={() => setStatus('resolved')}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={status === 'resolved' ? colors.resolvedText : colors.textMuted}
                />
                <Text
                  style={[
                    styles.statusChipText,
                    { color: status === 'resolved' ? colors.resolvedText : colors.textSecondary },
                  ]}
                >
                  Teslim Edildi
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Fotoğraf (Kamera + Galeri) */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>
            Fotoğraf (Kamera veya Galeri)
          </Text>
          {previewUri ? (
            <View style={[styles.previewWrap, { backgroundColor: colors.surfaceMuted }]}>
              <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="cover" />
              <Pressable style={styles.removePhotoBtn} onPress={handleRemoveImage}>
                <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                <Text style={styles.removePhotoText}>Kaldır</Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[
                styles.emptyPhotoBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="image-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.emptyPhotoText, { color: colors.textMuted }]}>
                Eşyanın fotoğrafını çekerek veya galeriden seçerek ekleyin
              </Text>
            </View>
          )}

          <View style={styles.photoBtnRow}>
            <Pressable
              style={[styles.mediaBtn, { backgroundColor: colors.primarySoft }]}
              onPress={handleCamera}
            >
              <Ionicons name="camera-outline" size={19} color={colors.primaryDark} />
              <Text style={[styles.mediaBtnText, { color: colors.primaryDark }]}>
                Kamerayla Çek
              </Text>
            </Pressable>
            <Pressable
              style={[styles.mediaBtn, { backgroundColor: colors.primarySoft }]}
              onPress={handleGallery}
            >
              <Ionicons name="images-outline" size={19} color={colors.primaryDark} />
              <Text style={[styles.mediaBtnText, { color: colors.primaryDark }]}>
                Galeriden Seç
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Başlık */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>Başlık *</Text>
          <TextInput
            style={inputThemed}
            placeholder="Örn: Siyah AirPods Pro kutusu, Öğrenci kimliği..."
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
            maxLength={90}
          />
        </View>

        {/* Kategori */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>Kategori</Text>
          <View style={styles.chipsWrap}>
            {ITEM_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <Pressable
                  key={cat}
                  style={[
                    styles.categoryChip,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Ionicons
                    name={getCategoryIcon(cat)}
                    size={14}
                    color={selected ? colors.primaryOnPrimary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.categoryChipText,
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

        {/* Konum + GPS */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>
            Konum (Kampüs Yeri &amp; GPS) *
          </Text>
          <TextInput
            style={inputThemed}
            placeholder="Örn: Mühendislik B Blok 2. Kat veya Kütüphane"
            placeholderTextColor={colors.textMuted}
            value={locationName}
            onChangeText={setLocationName}
            maxLength={140}
          />

          <View style={styles.gpsRow}>
            <Pressable
              style={[
                styles.gpsBtn,
                { backgroundColor: colors.darkBg, borderColor: colors.border },
                locating && styles.disabledBtn,
              ]}
              onPress={handleGetLocation}
              disabled={locating}
            >
              {locating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="locate" size={18} color="#FFFFFF" />
              )}
              <Text style={styles.gpsBtnText}>
                {locating ? 'Konum Alınıyor...' : 'Mevcut Konumumu Al (GPS)'}
              </Text>
            </Pressable>
          </View>

          {coordsLabel ? (
            <View style={[styles.coordsBadge, { backgroundColor: colors.foundSoft }]}>
              <Ionicons name="navigate-circle" size={16} color={colors.foundText} />
              <Text style={[styles.coordsText, { color: colors.foundText }]}>
                GPS Kaydedildi: {coordsLabel}
              </Text>
              <Pressable
                onPress={() => {
                  setLatitude(null);
                  setLongitude(null);
                }}
                hitSlop={8}
              >
                <Ionicons name="close-circle" size={17} color={colors.textMuted} />
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Açıklama */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>Açıklama *</Text>
          <TextInput
            style={[...inputThemed, styles.textArea]}
            placeholder="Eşyanın rengi, belirgin özellikleri veya teslim alınabileceği yer..."
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
          />
        </View>

        {/* Acil İlan + Ödül / Teşekkür Notu */}
        <View style={styles.fieldGroup}>
          <View
            style={[
              styles.urgentCard,
              {
                backgroundColor: isUrgent ? colors.lostSoft : colors.surface,
                borderColor: isUrgent ? colors.lost : colors.border,
              },
            ]}
          >
            <View style={styles.urgentLeft}>
              <View
                style={[
                  styles.urgentIconWrap,
                  { backgroundColor: isUrgent ? colors.lost : colors.surfaceMuted },
                ]}
              >
                <Ionicons
                  name="flash"
                  size={18}
                  color={isUrgent ? '#FFFFFF' : colors.textSecondary}
                />
              </View>
              <View style={styles.urgentCopy}>
                <Text style={[styles.urgentTitle, { color: colors.text }]}>Acil İlan</Text>
                <Text style={[styles.urgentSub, { color: colors.textSecondary }]}>
                  Kimlik, cüzdan veya önemli eşyalar için öne çıkar
                </Text>
              </View>
            </View>
            <Switch
              value={isUrgent}
              onValueChange={setIsUrgent}
              trackColor={{ false: colors.border, true: colors.lost }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>
            Ödül / Teşekkür Notu (İsteğe Bağlı)
          </Text>
          <TextInput
            style={inputThemed}
            placeholder="Örn: Bulana kampüste kahve benden ☕"
            placeholderTextColor={colors.textMuted}
            value={rewardNote}
            onChangeText={setRewardNote}
            maxLength={80}
          />
        </View>

        {/* İletişim Bilgisi */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>İletişim Bilgisi *</Text>
          <TextInput
            style={inputThemed}
            placeholder="Telefon, e-posta veya Instagram kullanıcı adı"
            placeholderTextColor={colors.textMuted}
            value={contactInfo}
            onChangeText={setContactInfo}
            maxLength={120}
          />
        </View>

        {/* Kaydet Butonu */}
        <Pressable
          style={[
            styles.submitOuter,
            { shadowColor: colors.primary },
            submitting && styles.disabledBtn,
          ]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          <LinearGradient
            colors={gradients.primaryBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.submitBtn}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons
                name={mode === 'create' ? 'add-circle-outline' : 'save-outline'}
                size={20}
                color="#FFFFFF"
              />
            )}
            <Text style={styles.submitBtnText}>
              {submitting ? 'Kaydediliyor...' : submitLabel}
            </Text>
          </LinearGradient>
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
    padding: SPACING.lg,
    paddingBottom: 44,
  },
  fieldGroup: {
    marginTop: SPACING.lg,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  typeRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  typeCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 4,
  },
  typeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  typeSub: {
    fontSize: 11,
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  statusChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewWrap: {
    position: 'relative',
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 210,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  removePhotoText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyPhotoBox: {
    height: 120,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: 6,
  },
  emptyPhotoText: {
    fontSize: 12,
    textAlign: 'center',
  },
  photoBtnRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  mediaBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gpsRow: {
    marginTop: SPACING.sm,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  gpsBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  coordsBadge: {
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  coordsText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  urgentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1.2,
  },
  urgentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  urgentIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentCopy: {
    flex: 1,
  },
  urgentTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  urgentSub: {
    fontSize: 11,
    marginTop: 2,
  },
  submitOuter: {
    marginTop: SPACING.xxl,
    borderRadius: RADIUS.lg,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: RADIUS.lg,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.65,
  },
});
