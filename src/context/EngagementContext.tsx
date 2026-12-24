import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchDeviceLocation } from '../services/deviceFeatures';
import {
  deleteUserNotification,
  fetchSavedItemIds,
  fetchUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  saveItemForUser,
  unsaveItemForUser,
} from '../services/engagementService';
import type { AppNotification } from '../types/item';
import type { Coordinates } from '../utils/geo';
import { useAuth } from './AuthContext';

interface EngagementContextValue {
  savedIds: string[];
  isSaved: (itemId: string) => boolean;
  toggleSave: (itemId: string) => Promise<boolean>;
  notifications: AppNotification[];
  unreadCount: number;
  loadingNotifications: boolean;
  refreshNotifications: () => Promise<void>;
  markRead: (notificationId: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  removeNotification: (notificationId: string) => Promise<void>;
  userCoords: Coordinates | null;
  userLocationLabel: string | null;
  locatingNearby: boolean;
  enableNearbyLocation: () => Promise<Coordinates>;
  clearNearbyLocation: () => void;
}

const EngagementContext = createContext<EngagementContextValue | undefined>(undefined);

export function EngagementProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [userLocationLabel, setUserLocationLabel] = useState<string | null>(null);
  const [locatingNearby, setLocatingNearby] = useState(false);

  const refreshSaved = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setSavedIds([]);
      return;
    }
    try {
      const ids = await fetchSavedItemIds(user.id);
      setSavedIds(ids);
    } catch {
      // Gracefully ignore if saved_items migration has not been run yet
    }
  }, [user]);

  const refreshNotifications = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setNotifications([]);
      return;
    }
    setLoadingNotifications(true);
    try {
      const list = await fetchUserNotifications(user.id);
      setNotifications(list);
    } catch {
      // Gracefully ignore if notifications table not yet created
    } finally {
      setLoadingNotifications(false);
    }
  }, [user]);

  useEffect(() => {
    refreshSaved();
    refreshNotifications();
  }, [refreshSaved, refreshNotifications]);

  const isSaved = useCallback(
    (itemId: string) => savedIds.includes(itemId),
    [savedIds]
  );

  const toggleSave = useCallback(
    async (itemId: string) => {
      if (!user) {
        throw new Error('İlan kaydetmek için giriş yapmalısınız.');
      }

      const currentlySaved = savedIds.includes(itemId);
      setSavedIds((prev) =>
        currentlySaved ? prev.filter((id) => id !== itemId) : [itemId, ...prev]
      );

      try {
        if (currentlySaved) {
          await unsaveItemForUser(user.id, itemId);
          return false;
        } else {
          await saveItemForUser(user.id, itemId);
          return true;
        }
      } catch (err) {
        // Revert optimistic update on failure
        setSavedIds((prev) =>
          currentlySaved ? [itemId, ...prev] : prev.filter((id) => id !== itemId)
        );
        throw err;
      }
    },
    [user, savedIds]
  );

  const markRead = useCallback(
    async (notificationId: string) => {
      if (!user) return;
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
      try {
        await markNotificationAsRead(user.id, notificationId);
      } catch {
        // ignore
      }
    },
    [user]
  );

  const markAllRead = useCallback(async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await markAllNotificationsAsRead(user.id);
    } catch {
      // ignore
    }
  }, [user]);

  const removeNotification = useCallback(
    async (notificationId: string) => {
      if (!user) return;
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      try {
        await deleteUserNotification(user.id, notificationId);
      } catch {
        // ignore
      }
    },
    [user]
  );

  const enableNearbyLocation = useCallback(async () => {
    setLocatingNearby(true);
    try {
      const captured = await fetchDeviceLocation();
      const coords: Coordinates = {
        latitude: captured.latitude,
        longitude: captured.longitude,
      };
      setUserCoords(coords);
      setUserLocationLabel(captured.label);
      return coords;
    } finally {
      setLocatingNearby(false);
    }
  }, []);

  const clearNearbyLocation = useCallback(() => {
    setUserCoords(null);
    setUserLocationLabel(null);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const value = useMemo<EngagementContextValue>(
    () => ({
      savedIds,
      isSaved,
      toggleSave,
      notifications,
      unreadCount,
      loadingNotifications,
      refreshNotifications,
      markRead,
      markAllRead,
      removeNotification,
      userCoords,
      userLocationLabel,
      locatingNearby,
      enableNearbyLocation,
      clearNearbyLocation,
    }),
    [
      savedIds,
      isSaved,
      toggleSave,
      notifications,
      unreadCount,
      loadingNotifications,
      refreshNotifications,
      markRead,
      markAllRead,
      removeNotification,
      userCoords,
      userLocationLabel,
      locatingNearby,
      enableNearbyLocation,
      clearNearbyLocation,
    ]
  );

  return <EngagementContext.Provider value={value}>{children}</EngagementContext.Provider>;
}

export function useEngagement(): EngagementContextValue {
  const ctx = useContext(EngagementContext);
  if (!ctx) {
    throw new Error('useEngagement must be used inside EngagementProvider');
  }
  return ctx;
}
