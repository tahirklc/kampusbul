import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ItemCard } from '../components/ItemCard';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useItems } from '../context/ItemsContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { RADIUS, SPACING } from '../theme/theme';
import { getInitials } from '../utils/formatters';
import { computeGamification } from '../utils/gamification';

type ProfileNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'ProfileTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type ProfileSection = 'mine' | 'saved' | 'badges';
type MyItemsFilter = 'all' | 'open' | 'resolved';

export function ProfileScreen() {
  const navigation = useNavigation<ProfileNavProp>();
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, displayName, signOut, updateFullName } = useAuth();
  const { items, refreshing, refreshItems } = useItems();
  const { savedIds, isSaved, toggleSave } = useEngagement();
  const { replayOnboarding } = useOnboarding();

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const [savingName, setSavingName] = useState(false);
  const [activeSection, setActiveSection] = useState<ProfileSection>('mine');
  const [myFilter, setMyFilter] = useState<MyItemsFilter>('all');

  const myItems = useMemo(
    () => (user ? items.filter((item) => item.user_id === user.id) : []),
    [items, user]
  );

  const savedItems = useMemo(
    () => items.filter((item) => savedIds.includes(item.id)),
    [items, savedIds]
  );

  const filteredMyItems = useMemo(() => {
    if (myFilter === 'open') return myItems.filter((i) => i.status === 'open');
    if (myFilter === 'resolved') return myItems.filter((i) => i.status === 'resolved');
    return myItems;
  }, [myItems, myFilter]);

  const myOpenCount = useMemo(
    () => myItems.filter((item) => item.status === 'open').length,
    [myItems]
  );

  const myResolvedCount = useMemo(
    () => myItems.filter((item) => item.status === 'resolved').length,
    [myItems]
  );

  const gamification = useMemo(
    () => computeGamification(myItems, savedItems.length),
    [myItems, savedItems.length]
  );

  const handleSaveName = async () => {
    if (!draftName.trim()) {
      Alert.alert('Geçersiz İsim', 'Ad Soyad boş bırakılamaz.');
      return;
    }
    setSavingName(true);
    try {
      await updateFullName(draftName);
      setEditingName(false);
    } catch (err) {
      Alert.alert(
        'Güncellenemedi',
        err instanceof Error ? err.message : 'İsim güncellenirken bir hata oluştu.'
      );
    } finally {
      setSavingName(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: () => {
          signOut().catch((err) => {
            Alert.alert('Hata', err instanceof Error ? err.message : 'Çıkış yapılamadı.');
          });
        },
      },
    ]);
  };

  // MİSAFİR PROFİL
  if (!user) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
        <ScrollView contentContainerStyle={styles.guestContent} showsVerticalScrollIndicator={false}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Profil</Text>

          <View style={styles.guestHero}>
            <Text style={[styles.guestHeadline, { color: colors.text }]}>
              Hesabına giriş yap
            </Text>
            <Text style={[styles.guestSub, { color: colors.textSecondary }]}>
              İlan yayınla, favorilerini senkronize et, yorum yap ve kampüs rozetlerini topla.
            </Text>

            <Pressable
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={() =>
                navigation.navigate('Auth', {
                  initialMode: 'login',
                  redirectToTab: 'ProfileTab',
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
                  redirectToTab: 'ProfileTab',
                })
              }
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Hesap Oluştur</Text>
            </Pressable>
          </View>

          <View style={[styles.menuGroup, { borderTopColor: colors.borderLight }]}>
            <Pressable
              style={[styles.menuRow, { borderBottomColor: colors.borderLight }]}
              onPress={toggleTheme}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color={colors.text}
              />
              <Text style={[styles.menuLabel, { color: colors.text }]}>
                {isDark ? 'Aydınlık tema' : 'Karanlık tema'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>

            <Pressable
              style={[styles.menuRow, { borderBottomColor: colors.borderLight }]}
              onPress={replayOnboarding}
            >
              <Ionicons name="sparkles-outline" size={20} color={colors.text} />
              <Text style={[styles.menuLabel, { color: colors.text }]}>Tanıtımı tekrar izle</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const displayedItems =
    activeSection === 'mine' ? filteredMyItems : activeSection === 'saved' ? savedItems : [];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <FlatList
        data={displayedItems}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => refreshItems(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            {/* Sade Üst Bar */}
            <View style={styles.topRow}>
              <Text style={[styles.pageTitle, { color: colors.text }]}>Profil</Text>
              <View style={styles.topActions}>
                <Pressable
                  style={[styles.iconBtn, { backgroundColor: colors.surface }]}
                  onPress={toggleTheme}
                  hitSlop={6}
                >
                  <Ionicons
                    name={isDark ? 'sunny-outline' : 'moon-outline'}
                    size={18}
                    color={colors.text}
                  />
                </Pressable>
                <Pressable
                  style={[styles.iconBtn, { backgroundColor: colors.surface }]}
                  onPress={replayOnboarding}
                  hitSlop={6}
                >
                  <Ionicons name="sparkles-outline" size={18} color={colors.text} />
                </Pressable>
                <Pressable
                  style={[styles.iconBtn, { backgroundColor: colors.surface }]}
                  onPress={handleSignOut}
                  hitSlop={6}
                >
                  <Ionicons name="log-out-outline" size={18} color={colors.lost} />
                </Pressable>
              </View>
            </View>

            {/* Kullanıcı Kimlik Satırı (Papara / Instagram Profil Stili) */}
            <View style={styles.identityRow}>
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <Text style={[styles.avatarText, { color: colors.primaryOnPrimary }]}>
                  {getInitials(displayName)}
                </Text>
              </View>

              <View style={styles.identityInfo}>
                {editingName ? (
                  <View style={styles.editRow}>
                    <TextInput
                      style={[
                        styles.nameInput,
                        { backgroundColor: colors.surface, color: colors.text },
                      ]}
                      value={draftName}
                      onChangeText={setDraftName}
                      autoFocus
                    />
                    <Pressable
                      style={[styles.smallBtn, { backgroundColor: colors.primary }]}
                      onPress={handleSaveName}
                      disabled={savingName}
                    >
                      {savingName ? (
                        <ActivityIndicator size="small" color={colors.primaryOnPrimary} />
                      ) : (
                        <Ionicons name="checkmark" size={16} color={colors.primaryOnPrimary} />
                      )}
                    </Pressable>
                    <Pressable
                      style={[styles.smallBtn, { backgroundColor: colors.surface }]}
                      onPress={() => {
                        setDraftName(displayName);
                        setEditingName(false);
                      }}
                    >
                      <Ionicons name="close" size={16} color={colors.text} />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.nameRow}>
                    <Text style={[styles.displayName, { color: colors.text }]} numberOfLines={1}>
                      {displayName}
                    </Text>
                    <Pressable
                      onPress={() => {
                        setDraftName(displayName);
                        setEditingName(true);
                      }}
                      hitSlop={8}
                    >
                      <Ionicons name="pencil-outline" size={16} color={colors.textMuted} />
                    </Pressable>
                  </View>
                )}

                <Text style={[styles.emailText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {user.email}
                </Text>
                <Text style={[styles.levelText, { color: colors.textMuted }]}>
                  {gamification.levelTitle} · {gamification.points} puan
                </Text>
              </View>
            </View>

            {/* Papara Çizgisinde İnce 4 Sütunlu Metrik Şeridi */}
            <View
              style={[
                styles.metricsRow,
                { borderTopColor: colors.borderLight, borderBottomColor: colors.borderLight },
              ]}
            >
              <View style={styles.metricCell}>
                <Text style={[styles.metricVal, { color: colors.text }]}>{myItems.length}</Text>
                <Text style={[styles.metricLbl, { color: colors.textMuted }]}>İlan</Text>
              </View>
              <View style={[styles.metricDiv, { backgroundColor: colors.borderLight }]} />
              <View style={styles.metricCell}>
                <Text style={[styles.metricVal, { color: colors.text }]}>{savedItems.length}</Text>
                <Text style={[styles.metricLbl, { color: colors.textMuted }]}>Kayıtlı</Text>
              </View>
              <View style={[styles.metricDiv, { backgroundColor: colors.borderLight }]} />
              <View style={styles.metricCell}>
                <Text style={[styles.metricVal, { color: colors.text }]}>{myResolvedCount}</Text>
                <Text style={[styles.metricLbl, { color: colors.textMuted }]}>Teslim</Text>
              </View>
              <View style={[styles.metricDiv, { backgroundColor: colors.borderLight }]} />
              <View style={styles.metricCell}>
                <Text style={[styles.metricVal, { color: colors.text }]}>
                  {gamification.unlockedCount}/6
                </Text>
                <Text style={[styles.metricLbl, { color: colors.textMuted }]}>Rozet</Text>
              </View>
            </View>

            {/* Alt Çizgili Sekmeler */}
            <View style={[styles.tabBar, { borderBottomColor: colors.borderLight }]}>
              {(
                [
                  { key: 'mine', label: 'İlanlarım' },
                  { key: 'saved', label: 'Kaydedilenler' },
                  { key: 'badges', label: 'Rozetler' },
                ] as { key: ProfileSection; label: string }[]
              ).map((tab) => {
                const active = activeSection === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    style={[styles.tabItem, active && { borderBottomColor: colors.primary }]}
                    onPress={() => setActiveSection(tab.key)}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        { color: active ? colors.text : colors.textMuted },
                        active && styles.tabTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {activeSection === 'mine' ? (
              <View style={styles.subFilterRow}>
                {(
                  [
                    { key: 'all', label: `Tümü (${myItems.length})` },
                    { key: 'open', label: `Aktif (${myOpenCount})` },
                    { key: 'resolved', label: `Teslim (${myResolvedCount})` },
                  ] as { key: MyItemsFilter; label: string }[]
                ).map((f) => {
                  const active = myFilter === f.key;
                  return (
                    <Pressable
                      key={f.key}
                      style={[
                        styles.subPill,
                        {
                          backgroundColor: active ? colors.primary : colors.surface,
                        },
                      ]}
                      onPress={() => setMyFilter(f.key)}
                    >
                      <Text
                        style={[
                          styles.subPillText,
                          { color: active ? colors.primaryOnPrimary : colors.textSecondary },
                        ]}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {activeSection === 'badges' ? (
              <View style={styles.badgesWrap}>
                <View style={[styles.scoreBox, { backgroundColor: colors.surface }]}>
                  <View style={styles.scoreTop}>
                    <View>
                      <Text style={[styles.scoreTitle, { color: colors.text }]}>
                        {gamification.levelTitle}
                      </Text>
                      <Text style={[styles.scoreSub, { color: colors.textMuted }]}>
                        Sonraki seviye: {gamification.nextLevelPoints} puan
                      </Text>
                    </View>
                    <Text style={[styles.scoreNum, { color: colors.text }]}>
                      {gamification.points}
                    </Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          backgroundColor: colors.primary,
                          width: `${Math.max(gamification.progress * 100, 6)}%`,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={[styles.badgeList, { borderTopColor: colors.borderLight }]}>
                  {gamification.badges.map((badge) => (
                    <View
                      key={badge.id}
                      style={[
                        styles.badgeRow,
                        {
                          borderBottomColor: colors.borderLight,
                          opacity: badge.unlocked ? 1 : 0.45,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.badgeIcon,
                          {
                            backgroundColor: badge.unlocked
                              ? colors.primary
                              : colors.surface,
                          },
                        ]}
                      >
                        <Ionicons
                          name={badge.unlocked ? badge.icon : 'lock-closed-outline'}
                          size={18}
                          color={badge.unlocked ? colors.primaryOnPrimary : colors.textMuted}
                        />
                      </View>
                      <View style={styles.badgeCopy}>
                        <Text style={[styles.badgeTitle, { color: colors.text }]}>
                          {badge.title}
                        </Text>
                        <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>
                          {badge.description}
                        </Text>
                      </View>
                      {badge.unlocked ? (
                        <Ionicons name="checkmark-circle" size={20} color={colors.found} />
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.gridCol}>
            <ItemCard
              item={item}
              variant="grid"
              isMine={item.user_id === user.id}
              saved={isSaved(item.id)}
              onToggleSave={() => toggleSave(item.id).catch(() => {})}
              onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
            />
          </View>
        )}
        ListEmptyComponent={
          activeSection === 'badges' ? undefined : (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {activeSection === 'saved' ? 'Kaydedilen ilan yok' : 'Henüz ilanın yok'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {activeSection === 'saved'
                  ? 'Beğendiğin ilanları kalp simgesiyle kaydet.'
                  : 'Kampüsteki ilk ilanını hemen oluştur.'}
              </Text>
              <Pressable
                style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
                onPress={() =>
                  navigation.navigate(activeSection === 'saved' ? 'HomeTab' : 'CreateTab')
                }
              >
                <Text style={[styles.emptyBtnText, { color: colors.primaryOnPrimary }]}>
                  {activeSection === 'saved' ? 'Keşfete Git' : 'İlan Oluştur'}
                </Text>
              </Pressable>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 32,
  },
  guestContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 10,
    paddingBottom: 40,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestHero: {
    paddingVertical: 28,
    gap: 10,
  },
  guestHeadline: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  guestSub: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 10,
  },
  primaryBtn: {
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
    height: 48,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  menuGroup: {
    marginTop: 12,
    borderTopWidth: 1,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
  },
  identityInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  displayName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  nameInput: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  smallBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailText: {
    fontSize: 13,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricDiv: {
    width: 1,
    height: 24,
  },
  metricVal: {
    fontSize: 17,
    fontWeight: '800',
  },
  metricLbl: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: 14,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: '800',
  },
  subFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  subPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  subPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  badgesWrap: {
    gap: 16,
  },
  scoreBox: {
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 12,
  },
  scoreTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  scoreSub: {
    fontSize: 12,
    marginTop: 2,
  },
  scoreNum: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  badgeList: {
    borderTopWidth: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  badgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCopy: {
    flex: 1,
    gap: 2,
  },
  badgeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  badgeDesc: {
    fontSize: 12,
  },
  gridRow: {
    gap: 12,
  },
  gridCol: {
    flex: 1,
    maxWidth: '50%',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 56,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: RADIUS.full,
  },
  emptyBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
