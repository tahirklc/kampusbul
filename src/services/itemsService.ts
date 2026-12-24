import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  CreateItemInput,
  LostFoundItem,
  PickedImage,
  UpdateItemInput,
} from '../types/item';
import { base64ToArrayBuffer } from '../utils/base64';

const TABLE_NAME = 'lost_found_items';
const STORAGE_BUCKET = 'item-images';

function getExtensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('webp')) return 'webp';
  return 'jpg';
}

export async function uploadItemImage(
  userId: string,
  image: PickedImage
): Promise<{ imageUrl: string; imagePath: string }> {
  const ext = getExtensionFromMime(image.mimeType);
  const contentType = image.mimeType || 'image/jpeg';
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const arrayBuffer = base64ToArrayBuffer(image.base64);

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, arrayBuffer, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Fotoğraf yüklenemedi: ${uploadError.message}. Supabase Storage içinde "item-images" bucket'ının oluşturulduğundan emin olun.`
    );
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return {
    imageUrl: data.publicUrl,
    imagePath: filePath,
  };
}

export async function deleteItemImage(imagePath: string | null): Promise<void> {
  if (!imagePath) return;
  try {
    await supabase.storage.from(STORAGE_BUCKET).remove([imagePath]);
  } catch {
    // Best-effort cleanup; ignore storage removal failures
  }
}

export async function fetchAllItems(): Promise<LostFoundItem[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as LostFoundItem[];
}

export async function createLostFoundItem(
  user: User,
  ownerName: string,
  input: CreateItemInput,
  pickedImage?: PickedImage | null
): Promise<LostFoundItem> {
  let imageUrl: string | null = input.image_url ?? null;
  let imagePath: string | null = input.image_path ?? null;

  if (pickedImage) {
    const uploaded = await uploadItemImage(user.id, pickedImage);
    imageUrl = uploaded.imageUrl;
    imagePath = uploaded.imagePath;
  }

  const payload = {
    user_id: user.id,
    owner_name: ownerName,
    owner_email: user.email ?? null,
    type: input.type,
    status: 'open' as const,
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    location_name: input.location_name.trim(),
    latitude: input.latitude,
    longitude: input.longitude,
    contact_info: input.contact_info.trim(),
    is_urgent: Boolean(input.is_urgent),
    reward_note: input.reward_note?.trim() ? input.reward_note.trim() : null,
    image_url: imageUrl,
    image_path: imagePath,
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    if (imagePath) {
      await deleteItemImage(imagePath);
    }
    throw new Error(error.message);
  }

  return data as LostFoundItem;
}

export async function updateLostFoundItem(
  userId: string,
  existing: LostFoundItem,
  updates: UpdateItemInput,
  newPickedImage?: PickedImage | null,
  removeExistingImage = false
): Promise<LostFoundItem> {
  let imageUrl = existing.image_url;
  let imagePath = existing.image_path;
  const oldImagePath = existing.image_path;
  let uploadedNewPath: string | null = null;

  if (newPickedImage) {
    const uploaded = await uploadItemImage(userId, newPickedImage);
    imageUrl = uploaded.imageUrl;
    imagePath = uploaded.imagePath;
    uploadedNewPath = uploaded.imagePath;
  } else if (removeExistingImage) {
    imageUrl = null;
    imagePath = null;
  }

  const payload: Record<string, unknown> = {
    ...updates,
    image_url: imageUrl,
    image_path: imagePath,
  };

  if (typeof updates.title === 'string') payload.title = updates.title.trim();
  if (typeof updates.description === 'string') payload.description = updates.description.trim();
  if (typeof updates.location_name === 'string') payload.location_name = updates.location_name.trim();
  if (typeof updates.contact_info === 'string') payload.contact_info = updates.contact_info.trim();
  if (typeof updates.reward_note === 'string') {
    payload.reward_note = updates.reward_note.trim() ? updates.reward_note.trim() : null;
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(payload)
    .eq('id', existing.id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    if (uploadedNewPath) {
      await deleteItemImage(uploadedNewPath);
    }
    throw new Error(error.message);
  }

  if ((newPickedImage || removeExistingImage) && oldImagePath) {
    await deleteItemImage(oldImagePath);
  }

  return data as LostFoundItem;
}

export async function toggleLostFoundStatus(
  userId: string,
  item: LostFoundItem
): Promise<LostFoundItem> {
  const nextStatus = item.status === 'open' ? 'resolved' : 'open';
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ status: nextStatus })
    .eq('id', item.id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as LostFoundItem;
}

export async function deleteLostFoundItem(
  userId: string,
  item: LostFoundItem
): Promise<void> {
  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', item.id)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }

  if (item.image_path) {
    await deleteItemImage(item.image_path);
  }
}
