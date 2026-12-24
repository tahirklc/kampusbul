import { supabase } from '../lib/supabase';
import type { AppNotification, CommentKind, ItemComment } from '../types/item';

export async function fetchCommentsForItem(itemId: string): Promise<ItemComment[]> {
  const { data, error } = await supabase
    .from('item_comments')
    .select('*')
    .eq('item_id', itemId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as ItemComment[];
}

export async function addCommentToItem(
  userId: string,
  authorName: string,
  itemId: string,
  body: string,
  kind: CommentKind
): Promise<ItemComment> {
  const { data, error } = await supabase
    .from('item_comments')
    .insert({
      item_id: itemId,
      user_id: userId,
      author_name: authorName,
      kind,
      body: body.trim(),
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as ItemComment;
}

export async function deleteItemComment(userId: string, commentId: string): Promise<void> {
  const { error } = await supabase
    .from('item_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchSavedItemIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('saved_items')
    .select('item_id')
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []).map((row: { item_id: string }) => row.item_id);
}

export async function saveItemForUser(userId: string, itemId: string): Promise<void> {
  const { error } = await supabase
    .from('saved_items')
    .upsert({ user_id: userId, item_id: itemId }, { onConflict: 'user_id,item_id' });

  if (error) {
    throw new Error(error.message);
  }
}

export async function unsaveItemForUser(userId: string, itemId: string): Promise<void> {
  const { error } = await supabase
    .from('saved_items')
    .delete()
    .eq('user_id', userId)
    .eq('item_id', itemId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchUserNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as AppNotification[];
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteUserNotification(
  userId: string,
  notificationId: string
): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}
