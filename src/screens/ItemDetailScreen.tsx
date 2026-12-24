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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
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
  const { colors, gradients, isDark } = useTheme();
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
      setCommentsError('Yorumlar yüklenemedi (Supabase schema güncellemesini kontrol edin).');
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
        <Ionicons name="alert-circle-outline" size={48} color={colors.textMuted} />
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

  const placeholderGradient =
    item.status === 'resolved'
      ? gradients.resolvedCard
      : item.type === 'lost'
        ? gradients.lostCard
        : gradients.foundCard;

  const placeholderTint =
    item.status === 'resolved'
      ? colors.resolvedText
      : item.type === 'lost'
        ? colors.lostText
        : colors.foundText;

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
      // Ignore share cancellation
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
            Alert.alert(
              'Silme Hatası',
              err instanceof Error ? err.message : 'İlan silinemedi.'
            );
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
        {/* Üst Görsel / Kapak */}
        <View style={[styles.heroWrap, { backgroundColor: colors.darkBg }]}>
          {item.image_url ? (
            <>
              <Image source={{ uri: item.image_url }} style={styles.heroImage} resizeMode="cover" />
              <LinearGradient
                colors={['rgba(15,23,42,0.2)', 'transparent', 'rgba(15,23,42,0.5)']}
                style={StyleSheet.absoluteFill}
              />
            </>
          ) : (
            <LinearGradient
              colors={placeholderGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroPlaceholder}
            >
              <View
                style={[
                  styles.placeholderCircle,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)' },
                ]}
              >
                <Ionicons
                  name={getCategoryIcon(item.category)}
                  size={52}
                  color={placeholderTint}
                />
              </View>
              <Text style={[styles.heroPlaceholderText, { color: colors.textSecondary }]}>
                Fotoğraf eklenmemiş
              </Text>
            </LinearGradient>
          )}
        </View>

        {/* Yuvarlatılmış Üst Sheet İçerik */}
        <View style={[styles.contentSheet, { backgroundColor: colors.background }]}>
          <View style={styles.badgesRow}>
            <StatusBadge type={item.type} status={item.status} />
            {item.is_urgent && item.status === 'open' ? (
              <View style={styles.urgentBadge}>
                <Ionicons name="flash" size={12} color="#FFFFFF" />
                <Text style={styles.urgentBadgeText}>ACİL</Text>
              </View>
            ) : null}
            <View style={[styles.categoryBadge, { backgroundColor: colors.primarySoft }]}>
              <Ionicons
                name={getCategoryIcon(item.category)}
                size={14}
                color={colors.primaryDark}
              />
              <Text style={[styles.categoryBadgeText, { color: colors.primaryDark }]}>
                {item.category}
              </Text>
            </View>
            {distanceLabel ? (
              <View style={[styles.distanceBadge, { backgroundColor: colors.foundSoft }]}>
                <Ionicons name="navigate" size={12} color={colors.foundText} />
                <Text style={[styles.distanceBadgeText, { color: colors.foundText }]}>
                  {distanceLabel}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              {formatFullDate(item.created_at)}
            </Text>
          </View>

          {/* Hızlı Aksiyon Barı: Kaydet + WhatsApp/Sistem Paylaş */}
          <View style={styles.quickBar}>
            <Pressable
              style={[
                styles.quickBtn,
                {
                  backgroundColor: saved ? colors.lostSoft : colors.surface,
                  borderColor: saved ? colors.lost : colors.border,
                },
              ]}
              onPress={handleToggleSave}
            >
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={18}
                color={saved ? colors.lost : colors.text}
              />
              <Text
                style={[
                  styles.quickBtnText,
                  { color: saved ? colors.lostText : colors.text },
                ]}
              >
                {saved ? 'Kaydedildi' : 'Kaydet'}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.quickBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleShare}
            >
              <Ionicons name="share-social-outline" size={18} color={colors.primary} />
              <Text style={[styles.quickBtnText, { color: colors.text }]}>Paylaş</Text>
            </Pressable>
          </View>

          {/* Ödül / Teşekkür Notu */}
          {item.reward_note ? (
            <View
              style={[
                styles.rewardCard,
                { backgroundColor: colors.rewardBg, borderColor: colors.resolved },
              ]}
            >
              <Ionicons name="gift" size={20} color={colors.rewardText} />
              <View style={styles.rewardCopy}>
                <Text style={[styles.rewardTitle, { color: colors.rewardText }]}>
                  Ödül / Teşekkür Notu
                </Text>
                <Text style={[styles.rewardText, { color: colors.rewardText }]}>
                  {item.reward_note}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Açıklama */}
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Eşya Açıklaması</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              {item.description}
            </Text>
          </View>

          {/* Konum */}
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.sectionIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="location" size={16} color={colors.primaryDark} />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Konum Bilgisi</Text>
            </View>
            <Text style={[styles.locationText, { color: colors.text }]}>{item.location_name}</Text>

            {coordsText ? (
              <View style={[styles.gpsBox, { backgroundColor: colors.foundSoft }]}>
                <View style={styles.gpsInfo}>
                  <Ionicons name="navigate-circle" size={18} color={colors.foundText} />
                  <Text style={[styles.gpsCoords, { color: colors.foundText }]}>{coordsText}</Text>
                </View>
                <Pressable
                  style={[styles.mapBtn, { backgroundColor: colors.found }]}
                  onPress={handleOpenMap}
                >
                  <Ionicons name="map-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.mapBtnText}>Haritada Aç</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {/* İlan Sahibi & İletişim */}
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              İlan Sahibi &amp; İletişim
            </Text>
            <View style={styles.ownerRow}>
              <LinearGradient colors={gradients.primaryBtn} style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(item.owner_name)}</Text>
              </LinearGradient>
              <View style={styles.ownerMeta}>
                <Text style={[styles.ownerName, { color: colors.text }]}>{item.owner_name}</Text>
                <Text style={[styles.contactText, { color: colors.textSecondary }]}>
                  {item.contact_info}
                </Text>
              </View>
              <Pressable
                style={[styles.contactBtn, { backgroundColor: colors.primary }]}
                onPress={handleContact}
              >
                <Ionicons name="chatbubble-ellipses" size={18} color={colors.primaryOnPrimary} />
              </Pressable>
            </View>
          </View>

          {/* Yorumlar & Eşya Talepleri Bölümü */}
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={styles.commentsHeader}>
              <View style={styles.sectionHeaderRow}>
                <View style={[styles.sectionIcon, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="chatbubbles" size={15} color={colors.primaryDark} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Yorumlar &amp; Talepler ({comments.length})
                </Text>
              </View>
              <Pressable onPress={loadComments} hitSlop={8}>
                <Ionicons name="refresh" size={16} color={colors.textMuted} />
              </Pressable>
            </View>

            {loadingComments ? (
              <ActivityIndicator size="small" color={colors.primary} style={styles.commentLoader} />
            ) : commentsError ? (
              <Text style={[styles.commentsEmptyText, { color: colors.textMuted }]}>
                {commentsError}
              </Text>
            ) : comments.length === 0 ? (
              <Text style={[styles.commentsEmptyText, { color: colors.textMuted }]}>
                Henüz yorum yok. Eşyayla ilgili bilgi vermek veya "{claimLabel}" bildirimi göndermek
                için aşağıdan yazabilirsin.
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
                        styles.commentItem,
                        {
                          backgroundColor: isClaim ? colors.foundSoft : colors.background,
                          borderColor: isClaim ? colors.found : colors.borderLight,
                        },
                      ]}
                    >
                      <View style={styles.commentTop}>
                        <View style={styles.commentAuthorRow}>
                          <Text style={[styles.commentAuthor, { color: colors.text }]}>
                            {c.author_name}
                          </Text>
                          {isClaim ? (
                            <View style={[styles.claimTag, { backgroundColor: colors.found }]}>
                              <Ionicons name="hand-left" size={10} color="#FFFFFF" />
                              <Text style={styles.claimTagText}>{claimLabel}</Text>
                            </View>
                          ) : null}
                        </View>
                        <View style={styles.commentRight}>
                          <Text style={[styles.commentTime, { color: colors.textMuted }]}>
                            {formatRelativeDate(c.created_at)}
                          </Text>
                          {canDelete ? (
                            <Pressable onPress={() => handleDeleteComment(c)} hitSlop={8}>
                              <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                      <Text style={[styles.commentBody, { color: colors.textSecondary }]}>
                        {c.body}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Yorum / Talep Yazma Kutusu */}
            <View style={[styles.composerWrap, { borderTopColor: colors.borderLight }]}>
              <View style={styles.kindRow}>
                <Pressable
                  style={[
                    styles.kindBtn,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    commentKind === 'comment' && {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => setCommentKind('comment')}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={13}
                    color={commentKind === 'comment' ? colors.primaryDark : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.kindBtnText,
                      {
                        color:
                          commentKind === 'comment' ? colors.primaryDark : colors.textSecondary,
                      },
                    ]}
                  >
                    Yorum Yaz
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.kindBtn,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    commentKind === 'claim' && {
                      backgroundColor: colors.foundSoft,
                      borderColor: colors.found,
                    },
                  ]}
                  onPress={() => setCommentKind('claim')}
                >
                  <Ionicons
                    name="hand-left-outline"
                    size={13}
                    color={commentKind === 'claim' ? colors.foundText : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.kindBtnText,
                      { color: commentKind === 'claim' ? colors.foundText : colors.textSecondary },
                    ]}
                  >
                    {claimLabel}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.composerRow}>
                <TextInput
                  style={[
                    styles.commentInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder={
                    user
                      ? commentKind === 'claim'
                        ? 'İlan sahibine ulaşmak için kısa detay yaz...'
                        : 'Yorum veya bilgi yaz...'
                      : 'Yorum yazmak için giriş yapın...'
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
                    sendingComment && styles.disabledBtn,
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
                      name="send"
                      size={17}
                      color={commentKind === 'claim' ? '#FFFFFF' : colors.primaryOnPrimary}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {/* İlan Sahibi Yönetim Paneli */}
          {isOwner ? (
            <View
              style={[
                styles.ownerActionsCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>İlan Yönetimi</Text>

              <Pressable
                style={[
                  styles.statusActionBtn,
                  item.status === 'open'
                    ? { backgroundColor: colors.found }
                    : { backgroundColor: colors.primary },
                  busyAction !== null && styles.disabledBtn,
                ]}
                onPress={handleToggleStatus}
                disabled={busyAction !== null}
              >
                {busyAction === 'status' ? (
                  <ActivityIndicator
                    size="small"
                    color={item.status === 'open' ? '#FFFFFF' : colors.primaryOnPrimary}
                  />
                ) : (
                  <Ionicons
                    name={
                      item.status === 'open'
                        ? 'checkmark-done-circle-outline'
                        : 'refresh-circle-outline'
                    }
                    size={20}
                    color={item.status === 'open' ? '#FFFFFF' : colors.primaryOnPrimary}
                  />
                )}
                <Text
                  style={[
                    styles.statusActionText,
                    { color: item.status === 'open' ? '#FFFFFF' : colors.primaryOnPrimary },
                  ]}
                >
                  {item.status === 'open'
                    ? 'Teslim Edildi Olarak İşaretle'
                    : 'İlanı Tekrar Aktif Et'}
                </Text>
              </Pressable>

              <View style={styles.crudRow}>
                <Pressable
                  style={[
                    styles.editBtn,
                    { backgroundColor: colors.primarySoft },
                    busyAction !== null && styles.disabledBtn,
                  ]}
                  onPress={() => navigation.navigate('EditItem', { itemId: item.id })}
                  disabled={busyAction !== null}
                >
                  <Ionicons name="create-outline" size={18} color={colors.primaryDark} />
                  <Text style={[styles.editBtnText, { color: colors.primaryDark }]}>Düzenle</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.deleteBtn,
                    { backgroundColor: colors.lostSoft },
                    busyAction !== null && styles.disabledBtn,
                  ]}
                  onPress={handleDelete}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'delete' ? (
                    <ActivityIndicator size="small" color={colors.lostText} />
                  ) : (
                    <Ionicons name="trash-outline" size={18} color={colors.lostText} />
                  )}
                  <Text style={[styles.deleteBtnText, { color: colors.lostText }]}>Sil</Text>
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
    paddingBottom: 44,
  },
  heroWrap: {
    width: '100%',
    height: 290,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 22,
  },
  placeholderCircle: {
    width: 90,
    height: 90,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPlaceholderText: {
    fontSize: 13,
    fontWeight: '700',
  },
  contentSheet: {
    marginTop: -26,
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  urgentBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  distanceBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -6,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  quickBar: {
    flexDirection: 'row',
    gap: 10,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  rewardCopy: {
    flex: 1,
  },
  rewardTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  rewardText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    gap: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
  },
  locationText: {
    fontSize: 14,
    fontWeight: '600',
  },
  gpsBox: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 11,
    borderRadius: RADIUS.md,
  },
  gpsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  gpsCoords: {
    fontSize: 12,
    fontWeight: '700',
  },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  mapBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ownerMeta: {
    flex: 1,
  },
  ownerName: {
    fontSize: 15,
    fontWeight: '800',
  },
  contactText: {
    fontSize: 13,
    marginTop: 2,
  },
  contactBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentLoader: {
    paddingVertical: 14,
  },
  commentsEmptyText: {
    fontSize: 12,
    lineHeight: 18,
  },
  commentsList: {
    gap: 8,
  },
  commentItem: {
    padding: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 5,
  },
  commentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '800',
  },
  claimTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  claimTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  commentRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentTime: {
    fontSize: 11,
    fontWeight: '600',
  },
  commentBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  composerWrap: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
    gap: 8,
  },
  kindRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kindBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  kindBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerActionsCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    gap: SPACING.md,
  },
  statusActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  statusActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  crudRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.6,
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
    fontSize: 13,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: SPACING.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
