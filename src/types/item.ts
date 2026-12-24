export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'resolved';
export type CommentKind = 'comment' | 'claim';

export const ITEM_CATEGORIES = [
  'Elektronik',
  'Kimlik / Kart',
  'Cüzdan / Çanta',
  'Anahtar',
  'Kitap / Defter',
  'Giyim / Aksesuar',
  'Diğer',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface LostFoundItem {
  id: string;
  user_id: string;
  owner_name: string;
  owner_email: string | null;
  type: ItemType;
  status: ItemStatus;
  title: string;
  category: string;
  description: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  contact_info: string;
  image_url: string | null;
  image_path: string | null;
  is_urgent: boolean;
  reward_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateItemInput {
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  contact_info: string;
  is_urgent?: boolean;
  reward_note?: string | null;
  image_url?: string | null;
  image_path?: string | null;
}

export interface UpdateItemInput {
  type?: ItemType;
  status?: ItemStatus;
  title?: string;
  category?: string;
  description?: string;
  location_name?: string;
  latitude?: number | null;
  longitude?: number | null;
  contact_info?: string;
  is_urgent?: boolean;
  reward_note?: string | null;
  image_url?: string | null;
  image_path?: string | null;
}

export interface PickedImage {
  uri: string;
  base64: string;
  mimeType: string;
}

export interface ItemComment {
  id: string;
  item_id: string;
  user_id: string;
  author_name: string;
  kind: CommentKind;
  body: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  item_id: string | null;
  item_title: string;
  actor_name: string;
  kind: CommentKind;
  message: string;
  is_read: boolean;
  created_at: string;
}
