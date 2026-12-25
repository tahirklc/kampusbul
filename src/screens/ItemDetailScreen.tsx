import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { CampusMapView } from '../components/CampusMapView';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useItems } from '../context/ItemsContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';
import {
  addCommentToItem,
  deleteItemComment,
  fetchCommentsForItem,
} from '../services/engagementService';
import { RADIUS, SPACING } from '../theme/theme';
import type { CommentKind, ItemComment } from '../types/item';
import {
  formatCoords,
  formatFullDate,
  formatRelativeDate,
  getCategoryIcon,
  getInitials,
} from '../utils/formatters';
import { calculateDistanceMeters, formatDistance } from '../utils/geo';

type Props = NativeStackScreenProps<RootStackParamList, 'ItemDetail'>;

export function ItemDetailScreen({ route, navigation }: Props) {
  const { itemId } = route.params;
  const { colors } = useTheme();
  const { user, displayName } = useAuth();
  const { getItemById, toggleStatus, removeItem } = useItems();
  const { isSaved, toggleSave, userCoords } = useEngagement();

  const [busyAction, setBusyAction] = useState<'status' | 'delete' | null>(null);
  const [comments, setComments] = useState<ItemComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentKind, setCommentKind] = useState<CommentKind>('comment');
  const [sendingComment, setSendingComment] = useState(false);

  const item = getItemById(itemId);

  const loadComments = useCallback(async () => {
    setLoadingComments(true);
    setCommentsError(null);
    try {
      const list = await fetchCommentsForItem(itemId);
      setComments(list);
    } catch {
      setCommentsError('Yorumlar yüklenemedi.');
    } finally {
      setLoadingComments(false);
    }
  }, [itemId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  if (!item) {
    return (
      <View style={[styles.missingWrap, { backgroundColor: colors.background }]}>
        <Text style={[styles.missingTitle, { color: colors.text }]}>İlan bulunamadı</Text>
        <Text style={[styles.missingSub, { color: colors.textSecondary }]}>
          Bu ilan silinmiş veya artık mevcut değil.
        </Text>
        <Pressable
          style={[styles.backBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.backBtnText, { color: colors.primaryOnPrimary }]}>Geri Dön</Text>
        </Pressable>
      </View>
    );
  }

  const isOwner = Boolean(user && item.user_id === user.id);
  const saved = isSaved(item.id);
  const coordsText = formatCoords(item.latitude, item.longitude);
  const distanceLabel =
    userCoords && item.latitude != null && item.longitude != null
      ? formatDistance(
          calculateDistanceMeters(userCoords, {
            latitude: item.latitude,
            longitude: item.longitude,
          })
        )
      : null;

  const handleOpenMap = async () => {
    if (item.latitude == null || item.longitude == null) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Harita Açılamadı', 'Cihazda harita uygulaması başlatılamadı.');
    }
  };

  const handleShare = async () => {
    const tag = `${item.is_urgent ? '[ACİL] ' : ''}${item.type === 'lost' ? 'KAYIP EŞYA' : 'BULUNAN EŞYA'}`;
    const mapLine =
      item.latitude != null && item.longitude != null
        ? `\nHarita: https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`
        : '';
    const rewardLine = item.reward_note ? `\nÖdül/Not: ${item.reward_note}` : '';
    const message =
      `${tag} — ${item.title}\n` +
      `Kategori: ${item.category}\n` +
      `Konum: ${item.location_name}${mapLine}\n` +
      `Açıklama: ${item.description}${rewardLine}\n` +
      `İletişim: ${item.contact_info}\n\n` +
      `KampüsBul üzerinden paylaşıldı`;

    try {
      await Share.share({ message, title: item.title });
    } catch {
      // ignore
    }
  };

  const handleToggleSave = async () => {
    if (!user) {
      navigation.navigate('Auth', {
        initialMode: 'login',
        reason: 'İlanları favorilerine kaydetmek için giriş yap.',
      });
      return;
    }
    try {
      await toggleSave(item.id);
    } catch (err) {
      Alert.alert(
        'Kaydedilemedi',
        err instanceof Error ? err.message : 'İşlem sırasında bir hata oluştu.'
      );
    }
  };

  const handleContact = async () => {
    const raw = item.contact_info.trim();
    if (raw.includes('@') && !raw.startsWith('@')) {
      await Linking.openURL(`mailto:${raw}`).catch(() => {});
      return;
    }
    const digitsOnly = raw.replace(/[\s()-]/g, '');
    if (/^\+?\d{10,15}$/.test(digitsOnly)) {
      await Linking.openURL(`tel:${digitsOnly}`).catch(() => {});
      return;
    }
    Alert.alert('İletişim Bilgisi', `${item.owner_name}: ${raw}`);
  };

  const handleSendComment = async () => {
    if (!user) {
      navigation.navigate('Auth', {
        initialMode: 'login',
        reason: 'Yorum yazmak veya eşya talebi göndermek için giriş yap.',
      });
      return;
    }
    if (!commentText.trim()) {
      Alert.alert('Boş Mesaj', 'Lütfen göndermeden önce bir mesaj yazın.');
      return;
    }

    setSendingComment(true);
    try {
      const created = await addCommentToItem(
        user.id,
        displayName,
        item.id,
        commentText,
        commentKind
      );
      setComments((prev) => [...prev, created]);
      setCommentText('');
      setCommentKind('comment');
    } catch (err) {
      Alert.alert(
        'Gönderilemedi',
        err instanceof Error ? err.message : 'Yorum eklenirken bir hata oluştu.'
      );
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteComment = (comment: ItemComment) => {
    if (!user) return;
    Alert.alert('Yorumu Sil', 'Bu yorumu silmek istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteItemComment(user.id, comment.id);
            setComments((prev) => prev.filter((c) => c.id !== comment.id));
          } catch (err) {
            Alert.alert('Hata', err instanceof Error ? err.message : 'Yorum silinemedi.');
          }
        },
      },
    ]);
  };

  const handleToggleStatus = async () => {
    setBusyAction('status');
    try {
      await toggleStatus(item);
    } catch (err) {
      Alert.alert(
        'Durum Güncellenemedi',
        err instanceof Error ? err.message : 'Bir hata oluştu.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = () => {
    Alert.alert('İlanı Sil', 'Bu ilanı kalıcı olarak silmek istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          setBusyAction('delete');
          try {
            await removeItem(item);
            navigation.goBack();
          } catch (err) {
            Alert.alert('Silme Hatası', err instanceof Error ? err.message : 'İlan silinemedi.');
            setBusyAction(null);
          }
        },
      },
    ]);
  };

  const claimLabel = item.type === 'lost' ? 'Ben Buldum' : 'Bu Benim Eşyam';

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Tam Genişlik Sade Fotoğraf (Airbnb / Vinted tarzı) */}
        <View style={[styles.mediaBox, { backgroundColor: colors.surface }]}>
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={styles.emptyMedia}>
              <Ionicons name={getCategoryIcon(item.category)} size={48} color={colors.textMuted} />
              <Text style={[styles.emptyMediaText, { color: colors.textMuted }]}>
                Fotoğraf eklenmemiş
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          {/* Durum, Kategori ve Başlık */}
          <View style={styles.metaTopRow}>
            <StatusBadge type={item.type} status={item.status} />
            {item.is_urgent && item.status === 'open' ? (
              <View style={[styles.urgentPill, { backgroundColor: colors.lostSoft }]}>
                <Text style={[styles.urgentText, { color: colors.lostText }]}>Acil</Text>
              </View>
            ) : null}
            <Text style={[styles.catText, { color: colors.textMuted }]}>
              {item.category}
              {distanceLabel ? ` · ${distanceLabel}` : ''}
            </Text>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          <Text style={[styles.dateText, { color: colors.textMuted }]}>
            {formatFullDate(item.created_at)}
          </Text>

          {/* Kompakt Eylem Çubuğu */}
          <View style={styles.actionBar}>
            <Pressable
              style={[
                styles.actionBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleToggleSave}
            >
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={18}
                color={saved ? colors.lost : colors.text}
              />
              <Text style={[styles.actionBtnText, { color: colors.text }]}>
                {saved ? 'Kayıtlı' : 'Kaydet'}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.actionBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleShare}
            >
              <Ionicons name="share-outline" size={18} color={colors.text} />
              <Text style={[styles.actionBtnText, { color: colors.text }]}>Paylaş</Text>
            </Pressable>

            {coordsText ? (
              <Pressable
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={handleOpenMap}
              >
                <Ionicons name="map-outline" size={18} color={colors.text} />
                <Text style={[styles.actionBtnText, { color: colors.text }]}>Harita</Text>
              </Pressable>
            ) : null}
          </View>

          {item.reward_note ? (
            <View style={[styles.rewardStrip, { backgroundColor: colors.surface }]}>
              <Ionicons name="gift-outline" size={18} color={colors.text} />
              <Text style={[styles.rewardText, { color: colors.text }]}>
                <Text style={styles.bold}>Ödül / Not: </Text>
                {item.reward_note}
              </Text>
            </View>
          ) : null}

          {/* Açıklama */}
          <View style={[styles.section, { borderTopColor: colors.borderLight }]}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>Açıklama</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              {item.description}
            </Text>
          </View>

          {/* Konum */}
          <View style={[styles.section, { borderTopColor: colors.borderLight }]}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>Konum</Text>
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
              <View style={styles.locationCopy}>
                <Text style={[styles.locationMain, { color: colors.text }]}>
                  {item.location_name}
                </Text>
                {coordsText ? (
                  <Text style={[styles.locationCoords, { color: colors.textMuted }]}>
                    GPS: {coordsText}
                  </Text>
                ) : null}
              </View>
              {coordsText ? (
                <Pressable onPress={handleOpenMap} hitSlop={8}>
                  <Text style={[styles.linkText, { color: colors.text }]}>Yol Tarifi</Text>
                </Pressable>
              ) : null}
            </View>

            {coordsText ? (
              <View style={[styles.miniMapBox, { borderColor: colors.border }]}>
                <CampusMapView
                  items={[item]}
                  selectedId={item.id}
                  userCoords={userCoords}
                  interactive={false}
                />
                <Pressable
                  style={styles.miniMapTapOverlay}
                  onPress={handleOpenMap}
                  accessibilityLabel="Haritada aç"
                />
              </View>
            ) : null}
          </View>

          {/* İlan Sahibi */}
          <View style={[styles.section, { borderTopColor: colors.borderLight }]}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>İlan Sahibi</Text>
            <View style={styles.ownerRow}>
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <Text style={[styles.avatarText, { color: colors.primaryOnPrimary }]}>
                  {getInitials(item.owner_name)}
                </Text>
              </View>
              <View style={styles.ownerMeta}>
                <Text style={[styles.ownerName, { color: colors.text }]}>{item.owner_name}</Text>
                <Text style={[styles.contactText, { color: colors.textSecondary }]}>
                  {item.contact_info}
                </Text>
              </View>
              <Pressable
                style={[styles.contactPill, { backgroundColor: colors.primary }]}
                onPress={handleContact}
              >
                <Text style={[styles.contactPillText, { color: colors.primaryOnPrimary }]}>
                  Ulaş
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Yorumlar & Talepler */}
          <View style={[styles.section, { borderTopColor: colors.borderLight }]}>
            <View style={styles.sectionTopRow}>
              <Text style={[styles.sectionHeading, { color: colors.text }]}>
                Yorumlar ({comments.length})
              </Text>
              <Pressable onPress={loadComments} hitSlop={8}>
                <Ionicons name="refresh-outline" size={17} color={colors.textMuted} />
              </Pressable>
            </View>

            {loadingComments ? (
              <ActivityIndicator size="small" color={colors.text} style={styles.loader} />
            ) : commentsError ? (
              <Text style={[styles.emptyNote, { color: colors.textMuted }]}>{commentsError}</Text>
            ) : comments.length === 0 ? (
              <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
                Henüz yorum yok. İlk bilgiyi veya "{claimLabel}" talebini bırak.
              </Text>
            ) : (
              <View style={styles.commentsList}>
                {comments.map((c) => {
                  const isClaim = c.kind === 'claim';
                  const canDelete = Boolean(user && c.user_id === user.id);
                  return (
                    <View
                      key={c.id}
                      style={[
                        styles.commentRow,
                        {
                          borderBottomColor: colors.borderLight,
                          backgroundColor: isClaim ? colors.foundSoft : 'transparent',
                          paddingHorizontal: isClaim ? 12 : 0,
                          borderRadius: isClaim ? RADIUS.md : 0,
                        },
                      ]}
                    >
                      <View style={styles.commentHead}>
                        <Text style={[styles.commentAuthor, { color: colors.text }]}>
                          {c.author_name}
                        </Text>
                        {isClaim ? (
                          <Text style={[styles.claimLabel, { color: colors.foundText }]}>
                            · {claimLabel}
                          </Text>
                        ) : null}
                        <Text style={[styles.commentTime, { color: colors.textMuted }]}>
                          {formatRelativeDate(c.created_at)}
                        </Text>
                        {canDelete ? (
                          <Pressable onPress={() => handleDeleteComment(c)} hitSlop={8}>
                            <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                          </Pressable>
                        ) : null}
                      </View>
                      <Text style={[styles.commentBody, { color: colors.textSecondary }]}>
                        {c.body}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Yorum / Talep Girişi */}
            <View style={styles.composer}>
              <View style={styles.kindRow}>
                <Pressable
                  style={[
                    styles.kindChip,
                    {
                      backgroundColor:
                        commentKind === 'comment' ? colors.primary : colors.surface,
                    },
                  ]}
                  onPress={() => setCommentKind('comment')}
                >
                  <Text
                    style={[
                      styles.kindChipText,
                      {
                        color:
                          commentKind === 'comment'
                            ? colors.primaryOnPrimary
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    Yorum
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.kindChip,
                    {
                      backgroundColor: commentKind === 'claim' ? colors.found : colors.surface,
                    },
                  ]}
                  onPress={() => setCommentKind('claim')}
                >
                  <Text
                    style={[
                      styles.kindChipText,
                      { color: commentKind === 'claim' ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {claimLabel}
                  </Text>
                </Pressable>
              </View>

              <View style={[styles.inputBar, { backgroundColor: colors.surface }]}>
                <TextInput
                  style={[styles.commentInput, { color: colors.text }]}
                  placeholder={
                    user
                      ? commentKind === 'claim'
                        ? 'İlan sahibine kısa detay yaz...'
                        : 'Yorum ekle...'
                      : 'Yazmak için giriş yapın...'
                  }
                  placeholderTextColor={colors.textMuted}
                  value={commentText}
                  onChangeText={setCommentText}
                  maxLength={300}
                />
                <Pressable
                  style={[
                    styles.sendBtn,
                    {
                      backgroundColor: commentKind === 'claim' ? colors.found : colors.primary,
                    },
                    sendingComment && styles.disabled,
                  ]}
                  onPress={handleSendComment}
                  disabled={sendingComment}
                >
                  {sendingComment ? (
                    <ActivityIndicator
                      size="small"
                      color={commentKind === 'claim' ? '#FFFFFF' : colors.primaryOnPrimary}
                    />
                  ) : (
                    <Ionicons
                      name="arrow-up"
                      size={18}
                      color={commentKind === 'claim' ? '#FFFFFF' : colors.primaryOnPrimary}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {/* İlan Sahibi Kontrolleri */}
          {isOwner ? (
            <View style={[styles.section, { borderTopColor: colors.borderLight }]}>
              <Text style={[styles.sectionHeading, { color: colors.text }]}>İlanı Yönet</Text>

              <Pressable
                style={[
                  styles.fullBtn,
                  {
                    backgroundColor: item.status === 'open' ? colors.primary : colors.surface,
                    borderWidth: item.status === 'open' ? 0 : 1,
                    borderColor: colors.border,
                  },
                  busyAction !== null && styles.disabled,
                ]}
                onPress={handleToggleStatus}
                disabled={busyAction !== null}
              >
                {busyAction === 'status' ? (
                  <ActivityIndicator
                    size="small"
                    color={item.status === 'open' ? colors.primaryOnPrimary : colors.text}
                  />
                ) : (
                  <Text
                    style={[
                      styles.fullBtnText,
                      { color: item.status === 'open' ? colors.primaryOnPrimary : colors.text },
                    ]}
                  >
                    {item.status === 'open'
                      ? 'Teslim Edildi Olarak İşaretle'
                      : 'İlanı Tekrar Aktif Et'}
                  </Text>
                )}
              </Pressable>

              <View style={styles.ownerBtnRow}>
                <Pressable
                  style={[
                    styles.outlineBtn,
                    { borderColor: colors.border },
                    busyAction !== null && styles.disabled,
                  ]}
                  onPress={() => navigation.navigate('EditItem', { itemId: item.id })}
                  disabled={busyAction !== null}
                >
                  <Text style={[styles.outlineBtnText, { color: colors.text }]}>Düzenle</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.outlineBtn,
                    { borderColor: colors.lost },
                    busyAction !== null && styles.disabled,
                  ]}
                  onPress={handleDelete}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'delete' ? (
                    <ActivityIndicator size="small" color={colors.lost} />
                  ) : (
                    <Text style={[styles.outlineBtnText, { color: colors.lost }]}>Sil</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  mediaBox: {
    width: '100%',
    aspectRatio: 4 / 3,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  emptyMedia: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyMediaText: {
    fontSize: 13,
    fontWeight: '500',
  },
  body: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  metaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  urgentPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  urgentText: {
    fontSize: 11,
    fontWeight: '700',
  },
  catText: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 30,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  actionBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  rewardStrip: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: RADIUS.md,
  },
  rewardText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  bold: {
    fontWeight: '700',
  },
  section: {
    marginTop: 22,
    paddingTop: 18,
    borderTopWidth: 1,
    gap: 10,
  },
  sectionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 15,
    lineHeight: 23,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationCopy: {
    flex: 1,
    gap: 2,
  },
  locationMain: {
    fontSize: 14,
    fontWeight: '600',
  },
  locationCoords: {
    fontSize: 12,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  miniMapBox: {
    height: 170,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    marginTop: 4,
    position: 'relative',
  },
  miniMapTapOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  ownerMeta: {
    flex: 1,
    gap: 2,
  },
  ownerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  contactText: {
    fontSize: 13,
  },
  contactPill: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  loader: {
    paddingVertical: 14,
  },
  emptyNote: {
    fontSize: 13,
    lineHeight: 19,
  },
  commentsList: {
    gap: 4,
  },
  commentRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 4,
  },
  commentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '700',
  },
  claimLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  commentTime: {
    fontSize: 11,
    marginLeft: 'auto',
  },
  commentBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  composer: {
    marginTop: 8,
    gap: 10,
  },
  kindRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kindChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  kindChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingLeft: 16,
    paddingRight: 6,
    height: 46,
    gap: 8,
  },
  commentInput: {
    flex: 1,
    fontSize: 14,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullBtn: {
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  ownerBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  outlineBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.55,
  },
  missingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: 8,
  },
  missingTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  missingSub: {
    fontSize: 14,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
