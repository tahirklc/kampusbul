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
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING } from '../theme/theme';
import { ITEM_CATEGORIES } from '../types/item';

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

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'newest', label: 'En Yeni' },
  { key: 'nearest', label: 'En Yakın (GPS)' },
  { key: 'oldest', label: 'En Eski' },
  { key: 'title', label: 'A - Z' },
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
  const { colors } = useTheme();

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

        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={[styles.sheetHeader, { borderBottomColor: colors.borderLight }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Filtreler</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Sıralama</Text>
            <View style={styles.rowWrap}>
              {SORT_OPTIONS.map((opt) => {
                const selected = sortBy === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSortPress(opt.key)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.primaryOnPrimary : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Durum</Text>
            <View style={styles.rowWrap}>
              {TYPE_OPTIONS.map((opt) => {
                const selected = activeFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => onChangeFilter(opt.key)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.primaryOnPrimary : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Kategori</Text>
            <View style={styles.rowWrap}>
              {['Tümü', ...ITEM_CATEGORIES].map((cat) => {
                const selected = selectedCategory === cat;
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
                    onPress={() => onChangeCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.primaryOnPrimary : colors.text },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Seçenekler</Text>
            <View style={[styles.switchGroup, { borderTopColor: colors.borderLight }]}>
              <View style={[styles.switchRow, { borderBottomColor: colors.borderLight }]}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>Sadece acil ilanlar</Text>
                <Switch
                  value={onlyUrgent}
                  onValueChange={onToggleUrgent}
                  trackColor={{ false: colors.border, true: colors.lost }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.switchRow, { borderBottomColor: colors.borderLight }]}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  Sadece fotoğraflı ilanlar
                </Text>
                <Switch
                  value={onlyWithPhoto}
                  onValueChange={onTogglePhoto}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.switchRow, { borderBottomColor: colors.borderLight }]}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  Sadece GPS konumlu ilanlar
                </Text>
                <Switch
                  value={onlyWithGps}
                  onValueChange={onToggleGps}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.borderLight }]}>
            <Pressable style={styles.resetBtn} onPress={onReset}>
              <Text style={[styles.resetBtnText, { color: colors.text }]}>Temizle</Text>
            </Pressable>

            <Pressable
              style={[styles.applyBtn, { backgroundColor: colors.primary }]}
              onPress={onClose}
            >
              <Text style={[styles.applyBtnText, { color: colors.primaryOnPrimary }]}>
                {resultCount} ilanı göster
              </Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '85%',
    paddingTop: 10,
    paddingBottom: 24,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  body: {
    padding: SPACING.xl,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  switchGroup: {
    borderTopWidth: 1,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: SPACING.xl,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  resetBtn: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  applyBtn: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
