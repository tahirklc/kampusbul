import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  createLostFoundItem,
  deleteLostFoundItem,
  fetchAllItems,
  toggleLostFoundStatus,
  updateLostFoundItem,
} from '../services/itemsService';
import type {
  CreateItemInput,
  LostFoundItem,
  PickedImage,
  UpdateItemInput,
} from '../types/item';
import { useAuth } from './AuthContext';

interface ItemsContextValue {
  items: LostFoundItem[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refreshItems: (isPullRefresh?: boolean) => Promise<void>;
  addItem: (input: CreateItemInput, pickedImage?: PickedImage | null) => Promise<LostFoundItem>;
  editItem: (
    existing: LostFoundItem,
    updates: UpdateItemInput,
    newPickedImage?: PickedImage | null,
    removeExistingImage?: boolean
  ) => Promise<LostFoundItem>;
  toggleStatus: (item: LostFoundItem) => Promise<LostFoundItem>;
  removeItem: (item: LostFoundItem) => Promise<void>;
  getItemById: (id: string) => LostFoundItem | undefined;
}

const ItemsContext = createContext<ItemsContextValue | undefined>(undefined);

export function ItemsProvider({ children }: { children: React.ReactNode }) {
  const { user, displayName } = useAuth();
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshItems = useCallback(async (isPullRefresh = false) => {
    if (!isSupabaseConfigured) {
      setItems([]);
      setError('Supabase yapılandırması eksik (.env dosyasını kontrol edin).');
      return;
    }

    if (isPullRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchAllItems();
      setItems(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'İlanlar yüklenirken bir hata oluştu.';
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshItems(false);
  }, [user?.id, refreshItems]);

  const addItem = useCallback(
    async (input: CreateItemInput, pickedImage?: PickedImage | null) => {
      if (!user) throw new Error('İlan eklemek için giriş yapmalısınız.');
      const created = await createLostFoundItem(user, displayName, input, pickedImage);
      setItems((prev) => [created, ...prev]);
      return created;
    },
    [user, displayName]
  );

  const editItem = useCallback(
    async (
      existing: LostFoundItem,
      updates: UpdateItemInput,
      newPickedImage?: PickedImage | null,
      removeExistingImage = false
    ) => {
      if (!user) throw new Error('İlan güncellemek için giriş yapmalısınız.');
      const updated = await updateLostFoundItem(
        user.id,
        existing,
        updates,
        newPickedImage,
        removeExistingImage
      );
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      return updated;
    },
    [user]
  );

  const toggleStatus = useCallback(
    async (item: LostFoundItem) => {
      if (!user) throw new Error('Durum güncellemek için giriş yapmalısınız.');
      const updated = await toggleLostFoundStatus(user.id, item);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      return updated;
    },
    [user]
  );

  const removeItem = useCallback(
    async (item: LostFoundItem) => {
      if (!user) throw new Error('İlan silmek için giriş yapmalısınız.');
      await deleteLostFoundItem(user.id, item);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
    },
    [user]
  );

  const getItemById = useCallback(
    (id: string) => items.find((item) => item.id === id),
    [items]
  );

  const value = useMemo<ItemsContextValue>(
    () => ({
      items,
      loading,
      refreshing,
      error,
      refreshItems,
      addItem,
      editItem,
      toggleStatus,
      removeItem,
      getItemById,
    }),
    [
      items,
      loading,
      refreshing,
      error,
      refreshItems,
      addItem,
      editItem,
      toggleStatus,
      removeItem,
      getItemById,
    ]
  );

  return <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>;
}

export function useItems(): ItemsContextValue {
  const ctx = useContext(ItemsContext);
  if (!ctx) {
    throw new Error('useItems must be used inside ItemsProvider');
  }
  return ctx;
}
