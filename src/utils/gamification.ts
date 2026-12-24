import { Ionicons } from '@expo/vector-icons';
import type { LostFoundItem } from '../types/item';

export interface CampusBadge {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  unlocked: boolean;
}

export interface GamificationSummary {
  points: number;
  levelTitle: string;
  nextLevelPoints: number;
  progress: number;
  unlockedCount: number;
  badges: CampusBadge[];
}

export function computeGamification(
  myItems: LostFoundItem[],
  savedCount: number
): GamificationSummary {
  const totalCount = myItems.length;
  const foundCount = myItems.filter((i) => i.type === 'found').length;
  const resolvedCount = myItems.filter((i) => i.status === 'resolved').length;
  const photoCount = myItems.filter((i) => Boolean(i.image_url)).length;
  const gpsCount = myItems.filter((i) => i.latitude != null && i.longitude != null).length;

  const points =
    totalCount * 10 +
    foundCount * 15 +
    resolvedCount * 30 +
    photoCount * 5 +
    gpsCount * 5 +
    Math.min(savedCount, 10) * 2;

  let levelTitle = 'Yeni Kampüs Üyesi';
  let nextLevelPoints = 30;
  let prevFloor = 0;

  if (points >= 180) {
    levelTitle = 'Kampüs Kahramanı';
    prevFloor = 180;
    nextLevelPoints = 250;
  } else if (points >= 110) {
    levelTitle = 'Kampüs Elçisi';
    prevFloor = 110;
    nextLevelPoints = 180;
  } else if (points >= 60) {
    levelTitle = 'Güvenilir Öğrenci';
    prevFloor = 60;
    nextLevelPoints = 110;
  } else if (points >= 30) {
    levelTitle = 'Kampüs Gözcüsü';
    prevFloor = 30;
    nextLevelPoints = 60;
  }

  const span = Math.max(nextLevelPoints - prevFloor, 1);
  const progress = Math.min(Math.max((points - prevFloor) / span, 0), 1);

  const badges: CampusBadge[] = [
    {
      id: 'first-post',
      title: 'İlk Adım',
      description: 'İlk kampüs ilanını paylaştın',
      icon: 'rocket',
      color: '#2563EB',
      unlocked: totalCount >= 1,
    },
    {
      id: 'sharp-eye',
      title: 'Keskin Göz',
      description: 'Fotoğraflı ilan oluşturdun',
      icon: 'camera',
      color: '#0EA5E9',
      unlocked: photoCount >= 1,
    },
    {
      id: 'gps-master',
      title: 'Konum Ustası',
      description: 'GPS koordinatıyla ilan ekledin',
      icon: 'navigate',
      color: '#10B981',
      unlocked: gpsCount >= 1,
    },
    {
      id: 'helper',
      title: 'Yardımsever',
      description: 'Kampüste bulunan eşya bildirdin',
      icon: 'sparkles',
      color: '#8B5CF6',
      unlocked: foundCount >= 1,
    },
    {
      id: 'hero',
      title: 'Kampüs Kahramanı',
      description: 'Bir eşyayı sahibine ulaştırdın',
      icon: 'trophy',
      color: '#F59E0B',
      unlocked: resolvedCount >= 1,
    },
    {
      id: 'watcher',
      title: 'Dikkatli Takipçi',
      description: 'İlan kaydederek takibe aldın',
      icon: 'heart',
      color: '#EF4444',
      unlocked: savedCount >= 1,
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return {
    points,
    levelTitle,
    nextLevelPoints,
    progress,
    unlockedCount,
    badges,
  };
}
