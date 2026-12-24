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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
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
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<ProfileNavProp>();
  const { colors, gradients, isDark, toggleTheme } = useTheme();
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

  // MİSAFİR PROFİL GÖRÜNÜMÜ
  if (!user) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.guestScroll}>
          <LinearGradient
            colors={gradients.profile}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 16 }]}
          >
            <View style={styles.heroOrb} />
            <View style={styles.profileTopBar}>
              <Text style={styles.profileScreenLabel}>Profilim</Text>
              <Pressable style={styles.logoutPill} onPress={toggleTheme}>
                <Ionicons
                  name={isDark ? 'sunny' : 'moon'}
                  size={15}
                  color={isDark ? '#FDE047' : '#FFFFFF'}
                />
                <Text style={styles.logoutPillText}>{isDark ? 'Açık' : 'Koyu'}</Text>
              </Pressable>
            </View>

            <View style={styles.guestAvatar}>
              <Ionicons name="person-outline" size={34} color="#FFFFFF" />
            </View>
            <Text style={styles.heroName}>Misafir Kullanıcı</Text>
            <Text style={styles.heroEmail}>
              İlan eklemek, favori kaydetmek ve rozet kazanmak için giriş yap
            </Text>
          </LinearGradient>

          <View style={styles.guestBody}>
            <View
              style={[
                styles.guestCtaCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  shadowColor: colors.shadow,
                },
              ]}
            >
              <Text style={[styles.guestCardTitle, { color: colors.text }]}>
                Hesabınla Devam Et
              </Text>
              <Text style={[styles.guestCardSub, { color: colors.textSecondary }]}>
                KampüsBul hesabınla fotoğraf ve GPS'li ilan paylaş, ilanlara yorum yap, favorilerini
                kaydet ve kampüs katkı rozetleri kazan.
              </Text>

              <Pressable
                style={styles.fullWidth}
                onPress={() =>
                  navigation.navigate('Auth', {
                    initialMode: 'login',
                    redirectToTab: 'ProfileTab',
                  })
                }
              >
                <LinearGradient
                  colors={gradients.primaryBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryBtn}
                >
                  <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Giriş Yap</Text>
                </LinearGradient>
              </Pressable>

              <Pressable
                style={[styles.secondaryBtn, { backgroundColor: colors.primarySoft }]}
                onPress={() =>
                  navigation.navigate('Auth', {
                    initialMode: 'register',
                    redirectToTab: 'ProfileTab',
                  })
                }
              >
                <Ionicons name="person-add-outline" size={18} color={colors.primaryDark} />
                <Text style={[styles.secondaryBtnText, { color: colors.primaryDark }]}>
                  Yeni Hesap Oluştur
                </Text>
              </Pressable>
            </View>

            <Pressable
              style={[
                styles.settingRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={toggleTheme}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={19}
                color={colors.primary}
              />
              <Text style={[styles.settingRowText, { color: colors.text }]}>
                {isDark ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>

            <Pressable
              style={[
                styles.settingRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={replayOnboarding}
            >
              <Ionicons name="sparkles-outline" size={19} color={colors.primary} />
              <Text style={[styles.settingRowText, { color: colors.text }]}>
                Tanıtım Ekranlarını Tekrar İzle
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  const displayedItems = activeSection === 'mine' ? filteredMyItems : activeSection === 'saved' ? savedItems : [];

  // GİRİŞ YAPMIŞ PROFİL GÖRÜNÜMÜ
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={displayedItems}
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
            <LinearGradient
              colors={gradients.profile}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.hero, { paddingTop: insets.top + 16 }]}
            >
              <View style={styles.heroOrb} />

              <View style={styles.profileTopBar}>
                <Text style={styles.profileScreenLabel}>Profilim</Text>
                <View style={styles.topBarActions}>
                  <Pressable style={styles.logoutPill} onPress={toggleTheme}>
                    <Ionicons
                      name={isDark ? 'sunny' : 'moon'}
                      size={15}
                      color={isDark ? '#FDE047' : '#FFFFFF'}
                    />
                  </Pressable>
                  <Pressable style={styles.logoutPill} onPress={replayOnboarding}>
                    <Ionicons name="sparkles-outline" size={15} color="#FFFFFF" />
                    <Text style={styles.logoutPillText}>Tanıtım</Text>
                  </Pressable>
                  <Pressable style={styles.logoutPill} onPress={handleSignOut}>
                    <Ionicons name="log-out-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.logoutPillText}>Çıkış</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
              </View>

              {editingName ? (
                <View style={styles.editNameRow}>
                  <TextInput
                    style={styles.nameInput}
                    value={draftName}
                    onChangeText={setDraftName}
                    placeholder="Ad Soyad"
                    placeholderTextColor="rgba(255,255,255,0.6)"
                    autoFocus
                  />
                  <Pressable
                    style={styles.iconSaveBtn}
                    onPress={handleSaveName}
                    disabled={savingName}
                  >
                    {savingName ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                    )}
                  </Pressable>
                  <Pressable
                    style={styles.iconCancelBtn}
                    onPress={() => {
                      setDraftName(displayName);
                      setEditingName(false);
                    }}
                  >
                    <Ionicons name="close" size={18} color="#FFFFFF" />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.nameRow}>
                  <Text style={styles.heroName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <Pressable
                    style={styles.editPencilBtn}
                    onPress={() => {
                      setDraftName(displayName);
                      setEditingName(true);
                    }}
                    hitSlop={8}
                  >
                    <Ionicons name="pencil" size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              )}

              <Text style={styles.heroEmail} numberOfLines={1}>
                {user.email}
              </Text>

              {/* Seviye Rozeti */}
              <View style={styles.levelBadge}>
                <Ionicons name="trophy" size={13} color="#FDE047" />
                <Text style={styles.levelBadgeText}>
                  {gamification.levelTitle} • {gamification.points} Puan
                </Text>
              </View>
            </LinearGradient>

            {/* Yüzen İstatistik Kartı */}
            <View style={styles.floatingSection}>
              <View
                style={[
                  styles.statsCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    shadowColor: colors.shadow,
                  },
                ]}
              >
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: colors.text }]}>{myItems.length}</Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>İlanım</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: colors.lost }]}>
                    {savedItems.length}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Kayıtlı</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: colors.foundText }]}>
                    {myResolvedCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Teslim</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: colors.resolvedText }]}>
                    {gamification.unlockedCount}/6
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Rozet</Text>
                </View>
              </View>

              {/* Ana Sekmeler: İlanlarım | Kaydedilenler | Rozetlerim */}
              <View style={[styles.sectionTabs, { backgroundColor: colors.surfaceMuted }]}>
                {(
                  [
                    { key: 'mine', label: `İlanlarım (${myItems.length})`, icon: 'list-outline' },
                    {
                      key: 'saved',
                      label: `Kayıtlı (${savedItems.length})`,
                      icon: 'heart-outline',
                    },
                    {
                      key: 'badges',
                      label: `Rozetler`,
                      icon: 'trophy-outline',
                    },
                  ] as {
                    key: ProfileSection;
                    label: string;
                    icon: keyof typeof Ionicons.glyphMap;
                  }[]
                ).map((tab) => {
                  const active = activeSection === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      style={[
                        styles.sectionTabBtn,
                        active && { backgroundColor: colors.surface },
                      ]}
                      onPress={() => setActiveSection(tab.key)}
                    >
                      <Ionicons
                        name={tab.icon}
                        size={14}
                        color={active ? colors.primary : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.sectionTabText,
                          { color: active ? colors.primary : colors.textSecondary },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* İlanlarım alt filtresi */}
              {activeSection === 'mine' ? (
                <View style={styles.myFilterRow}>
                  {(
                    [
                      { key: 'all', label: `Tümü (${myItems.length})` },
                      { key: 'open', label: `Aktif (${myOpenCount})` },
                      { key: 'resolved', label: `Teslim (${myResolvedCount})` },
                    ] as { key: MyItemsFilter; label: string }[]
                  ).map((tab) => {
                    const active = myFilter === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        style={[
                          styles.myFilterPill,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                          active && {
                            backgroundColor: colors.primary,
                            borderColor: colors.primary,
                          },
                        ]}
                        onPress={() => setMyFilter(tab.key)}
                      >
                        <Text
                          style={[
                            styles.myFilterText,
                            { color: active ? colors.primaryOnPrimary : colors.textSecondary },
                          ]}
                        >
                          {tab.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* Rozetler & Katkı Puanı Görünümü */}
              {activeSection === 'badges' ? (
                <View style={styles.badgesSection}>
                  <View
                    style={[
                      styles.scoreCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.scoreHeader}>
                      <View>
                        <Text style={[styles.scoreTitle, { color: colors.text }]}>
                          {gamification.levelTitle}
                        </Text>
                        <Text style={[styles.scoreSub, { color: colors.textSecondary }]}>
                          Sonraki seviye için hedef: {gamification.nextLevelPoints} puan
                        </Text>
                      </View>
                      <View style={[styles.pointsPill, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[styles.pointsPillText, { color: colors.primaryDark }]}>
                          {gamification.points} Puan
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
                      <LinearGradient
                        colors={gradients.primaryBtn}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[
                          styles.progressFill,
                          { width: `${Math.max(gamification.progress * 100, 6)}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.badgeGrid}>
                    {gamification.badges.map((badge) => (
                      <View
                        key={badge.id}
                        style={[
                          styles.badgeCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: badge.unlocked ? badge.color : colors.border,
                            opacity: badge.unlocked ? 1 : 0.55,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.badgeIconCircle,
                            {
                              backgroundColor: badge.unlocked
                                ? `${badge.color}22`
                                : colors.surfaceMuted,
                            },
                          ]}
                        >
                          <Ionicons
                            name={badge.unlocked ? badge.icon : 'lock-closed-outline'}
                            size={24}
                            color={badge.unlocked ? badge.color : colors.textMuted}
                          />
                        </View>
                        <Text style={[styles.badgeTitle, { color: colors.text }]}>
                          {badge.title}
                        </Text>
                        <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>
                          {badge.description}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.cardPad}>
            <ItemCard
              item={item}
              isMine={item.user_id === user.id}
              saved={isSaved(item.id)}
              onToggleSave={() => toggleSave(item.id).catch(() => {})}
              onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
            />
          </View>
        )}
        ListEmptyComponent={
          activeSection === 'badges' ? undefined : (
            <View style={styles.emptyWrap}>
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.emptyIconCircle, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons
                    name={activeSection === 'saved' ? 'heart-outline' : 'folder-open-outline'}
                    size={32}
                    color={colors.primaryDark}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {activeSection === 'saved'
                    ? 'Henüz kaydettiğin ilan yok'
                    : myItems.length === 0
                      ? 'Henüz ilan eklemedin'
                      : 'Bu filtrede ilan yok'}
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  {activeSection === 'saved'
                    ? 'Keşfet ekranında ilgilendiğin ilanların kalp ikonuna basarak takibe alabilirsin.'
                    : 'Kampüste kaybettiğin veya bulduğun bir eşyayı fotoğraf ve konumla hemen paylaş.'}
                </Text>
                <Pressable
                  style={styles.createBtnWrap}
                  onPress={() =>
                    navigation.navigate(activeSection === 'saved' ? 'HomeTab' : 'CreateTab')
                  }
                >
                  <LinearGradient
                    colors={gradients.primaryBtn}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.createBtn}
                  >
                    <Ionicons
                      name={activeSection === 'saved' ? 'compass-outline' : 'add-circle-outline'}
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.createBtnText}>
                      {activeSection === 'saved' ? 'İlanları Keşfet' : 'Yeni İlan Oluştur'}
                    </Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 32,
  },
  guestScroll: {
    flexGrow: 1,
    paddingBottom: 36,
  },
  hero: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: 46,
    borderBottomLeftRadius: RADIUS.xxl,
    borderBottomRightRadius: RADIUS.xxl,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    top: -40,
    left: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  profileTopBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  profileScreenLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  logoutPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  guestAvatar: {
    width: 78,
    height: 78,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 74,
    height: 74,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  editPencilBtn: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '88%',
    marginBottom: 4,
  },
  nameInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  iconSaveBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCancelBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmail: {
    fontSize: 13,
    color: '#A1A1AA',
    marginTop: 4,
    textAlign: 'center',
  },
  levelBadge: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  levelBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  guestBody: {
    paddingHorizontal: SPACING.xl,
    marginTop: -28,
    gap: SPACING.md,
  },
  guestCtaCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 5,
    alignItems: 'center',
  },
  guestCardTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  guestCardSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: SPACING.lg,
  },
  fullWidth: {
    width: '100%',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
  },
  settingRowText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  floatingSection: {
    paddingHorizontal: SPACING.lg,
    marginTop: -26,
    marginBottom: SPACING.md,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    paddingVertical: 15,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 5,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  statValue: {
    fontSize: 19,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionTabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADIUS.lg,
    marginTop: SPACING.lg,
    gap: 4,
  },
  sectionTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  sectionTabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  myFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.md,
  },
  myFilterPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  myFilterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgesSection: {
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  scoreCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    gap: 12,
  },
  scoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  scoreTitle: {
    fontSize: 16,
    fontWeight: '900',
  },
  scoreSub: {
    fontSize: 12,
    marginTop: 2,
  },
  pointsPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  pointsPillText: {
    fontSize: 13,
    fontWeight: '900',
  },
  progressTrack: {
    height: 9,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeCard: {
    width: '48.3%',
    borderRadius: RADIUS.lg,
    borderWidth: 1.3,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 6,
  },
  badgeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  badgeTitle: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 15,
  },
  cardPad: {
    paddingHorizontal: SPACING.lg,
  },
  emptyWrap: {
    paddingHorizontal: SPACING.lg,
  },
  emptyBox: {
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    paddingVertical: 36,
    paddingHorizontal: SPACING.xl,
    gap: 8,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  createBtnWrap: {
    marginTop: SPACING.sm,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
