import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING } from '../theme/theme';
import { ITEM_CATEGORIES } from '../types/item';
import { getCategoryIcon } from '../utils/formatters';

export type FilterTab = 'all' | 'lost' | 'found' | 'resolved';
export type SortOption = 'newest' | 'oldest' | 'title' | 'nearest';

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  activeFilter: FilterTab;
  onChangeFilter: (next: FilterTab) => void;
  selectedCategory: string;
  onChangeCategory: (next: string) => void;
  sortBy: SortOption;
  onChangeSort: (next: SortOption) => void;
  onlyWithPhoto: boolean;
  onTogglePhoto: (val: boolean) => void;
  onlyWithGps: boolean;
  onToggleGps: (val: boolean) => void;
  onlyUrgent: boolean;
  onToggleUrgent: (val: boolean) => void;
  hasUserCoords: boolean;
  onRequestNearby: () => void;
  onReset: () => void;
  resultCount: number;
}

const TYPE_OPTIONS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'lost', label: 'Kayıp' },
  { key: 'found', label: 'Bulunan' },
  { key: 'resolved', label: 'Teslim Edildi' },
];

const SORT_OPTIONS: { key: SortOption; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'newest', label: 'En Yeni', icon: 'time-outline' },
  { key: 'nearest', label: 'En Yakın', icon: 'navigate-outline' },
  { key: 'oldest', label: 'En Eski', icon: 'hourglass-outline' },
  { key: 'title', label: 'A - Z', icon: 'text-outline' },
];

export function FilterModal({
  visible,
  onClose,
  activeFilter,
  onChangeFilter,
  selectedCategory,
  onChangeCategory,
  sortBy,
  onChangeSort,
  onlyWithPhoto,
  onTogglePhoto,
  onlyWithGps,
  onToggleGps,
  onlyUrgent,
  onToggleUrgent,
  hasUserCoords,
  onRequestNearby,
  onReset,
  resultCount,
}: FilterModalProps) {
  const { colors, gradients } = useTheme();

  const handleSortPress = (key: SortOption) => {
    if (key === 'nearest' && !hasUserCoords) {
      onRequestNearby();
    }
    onChangeSort(key);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={[styles.sheetHeader, { borderBottomColor: colors.borderLight }]}>
            <View>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Filtrele &amp; Sırala</Text>
              <Text style={[styles.sheetSub, { color: colors.textSecondary }]}>
                Aradığın eşyaya hızlıca ulaş
              </Text>
            </View>
            <Pressable
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={onClose}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Sıralama */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Sıralama</Text>
            <View style={styles.rowWrap}>
              {SORT_OPTIONS.map((opt) => {
                const selected = sortBy === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[
                      styles.sortChip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                    onPress={() => handleSortPress(opt.key)}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={15}
                      color={selected ? colors.primaryOnPrimary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.primaryOnPrimary : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Durum / Tür */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>İlan Türü / Durumu</Text>
            <View style={styles.rowWrap}>
              {TYPE_OPTIONS.map((opt) => {
                const selected = activeFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                    onPress={() => onChangeFilter(opt.key)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.primaryOnPrimary : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Kategori */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Kategori</Text>
            <View style={styles.rowWrap}>
              {['Tümü', ...ITEM_CATEGORIES].map((cat) => {
                const selected = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                    onPress={() => onChangeCategory(cat)}
                  >
                    {cat !== 'Tümü' ? (
                      <Ionicons
                        name={getCategoryIcon(cat)}
                        size={14}
                        color={selected ? colors.primaryOnPrimary : colors.textSecondary}
                      />
                    ) : null}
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

            {/* Özel Seçenekler */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Özel Filtreler</Text>
            <View
              style={[
                styles.toggleCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={[styles.toggleIcon, { backgroundColor: colors.lostSoft }]}>
                    <Ionicons name="flash" size={18} color={colors.lostText} />
                  </View>
                  <View style={styles.toggleCopy}>
                    <Text style={[styles.toggleLabel, { color: colors.text }]}>
                      Sadece Acil İlanlar
                    </Text>
                    <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                      Acil olarak işaretlenmiş ilanları göster
                    </Text>
                  </View>
                </View>
                <Switch
                  value={onlyUrgent}
                  onValueChange={onToggleUrgent}
                  trackColor={{ false: colors.border, true: colors.lost }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={[styles.toggleIcon, { backgroundColor: colors.primarySoft }]}>
                    <Ionicons name="image-outline" size={18} color={colors.primaryDark} />
                  </View>
                  <View style={styles.toggleCopy}>
                    <Text style={[styles.toggleLabel, { color: colors.text }]}>
                      Sadece Fotoğraflı İlanlar
                    </Text>
                    <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                      Görseli eklenmiş ilanları göster
                    </Text>
                  </View>
                </View>
                <Switch
                  value={onlyWithPhoto}
                  onValueChange={onTogglePhoto}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={[styles.toggleIcon, { backgroundColor: colors.foundSoft }]}>
                    <Ionicons name="navigate-outline" size={18} color={colors.foundText} />
                  </View>
                  <View style={styles.toggleCopy}>
                    <Text style={[styles.toggleLabel, { color: colors.text }]}>
                      Sadece GPS Konumlu İlanlar
                    </Text>
                    <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                      Haritada açılabilen konumları göster
                    </Text>
                  </View>
                </View>
                <Switch
                  value={onlyWithGps}
                  onValueChange={onToggleGps}
                  trackColor={{ false: colors.border, true: colors.found }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.borderLight }]}>
            <Pressable
              style={[styles.resetBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={onReset}
            >
              <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>Sıfırla</Text>
            </Pressable>

            <Pressable style={styles.applyWrap} onPress={onClose}>
              <LinearGradient
                colors={gradients.primaryBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.applyBtn}
              >
                <Text style={styles.applyBtnText}>Sonuçları Göster ({resultCount})</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    maxHeight: '86%',
    paddingTop: 10,
    paddingBottom: 24,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  sheetSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: SPACING.xl,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 6,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortChip: {
    minWidth: '46%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  toggleCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 4,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 11,
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  resetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  applyWrap: {
    flex: 1,
  },
  applyBtn: {
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
