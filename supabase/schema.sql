-- KampüsBul v2 - Supabase Tam Kurulum Şeması
-- Yeni bir projede bu dosyanın tamamını Supabase -> SQL Editor içinde çalıştırabilirsiniz.

-- 1. Kayıp & Bulunan Eşya İlanları Tablosu
create table if not exists public.lost_found_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  owner_name text not null,
  owner_email text,
  type text not null check (type in ('lost', 'found')),
  status text not null default 'open' check (status in ('open', 'resolved')),
  title text not null,
  category text not null,
  description text not null,
  location_name text not null,
  latitude double precision,
  longitude double precision,
  contact_info text not null,
  image_url text,
  image_path text,
  is_urgent boolean not null default false,
  reward_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lost_found_items
  add column if not exists is_urgent boolean not null default false;
alter table public.lost_found_items
  add column if not exists reward_note text;

create index if not exists idx_lost_found_items_created_at
  on public.lost_found_items (created_at desc);
create index if not exists idx_lost_found_items_user_id
  on public.lost_found_items (user_id);
create index if not exists idx_lost_found_items_type_status
  on public.lost_found_items (type, status);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_lost_found_items_updated_at on public.lost_found_items;
create trigger set_lost_found_items_updated_at
  before update on public.lost_found_items
  for each row
  execute function public.handle_updated_at();

alter table public.lost_found_items enable row level security;

drop policy if exists "Authenticated users can view all items" on public.lost_found_items;
drop policy if exists "Anyone can view all items" on public.lost_found_items;
create policy "Anyone can view all items"
  on public.lost_found_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can insert their own items" on public.lost_found_items;
create policy "Users can insert their own items"
  on public.lost_found_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own items" on public.lost_found_items;
create policy "Users can update their own items"
  on public.lost_found_items
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own items" on public.lost_found_items;
create policy "Users can delete their own items"
  on public.lost_found_items
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2. İlan Yorumları & "Bu Benim / Ben Buldum" Talepleri Tablosu
create table if not exists public.item_comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.lost_found_items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null,
  kind text not null default 'comment' check (kind in ('comment', 'claim')),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_item_comments_item_id
  on public.item_comments (item_id, created_at asc);

alter table public.item_comments enable row level security;

drop policy if exists "Anyone can view comments" on public.item_comments;
create policy "Anyone can view comments"
  on public.item_comments
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can insert own comments" on public.item_comments;
create policy "Users can insert own comments"
  on public.item_comments
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own comments" on public.item_comments;
create policy "Users can delete own comments"
  on public.item_comments
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Favoriler / Kaydedilen İlanlar Tablosu
create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.lost_found_items (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create index if not exists idx_saved_items_user_id
  on public.saved_items (user_id, created_at desc);

alter table public.saved_items enable row level security;

drop policy if exists "Users can view own saved items" on public.saved_items;
create policy "Users can view own saved items"
  on public.saved_items
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can save items" on public.saved_items;
create policy "Users can save items"
  on public.saved_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can unsave items" on public.saved_items;
create policy "Users can unsave items"
  on public.saved_items
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Bildirimler Tablosu + Otomatik Yorum/Talep Tetikleyicisi
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid references public.lost_found_items (id) on delete cascade,
  item_title text not null,
  actor_name text not null,
  kind text not null default 'comment' check (kind in ('comment', 'claim')),
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own notifications" on public.notifications;
create policy "Users can delete own notifications"
  on public.notifications
  for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.notify_item_owner_on_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
  v_item_title text;
begin
  select user_id, title
    into v_owner_id, v_item_title
  from public.lost_found_items
  where id = new.item_id;

  if v_owner_id is not null and v_owner_id <> new.user_id then
    insert into public.notifications (
      user_id,
      item_id,
      item_title,
      actor_name,
      kind,
      message
    ) values (
      v_owner_id,
      new.item_id,
      coalesce(v_item_title, 'İlan'),
      new.author_name,
      new.kind,
      left(new.body, 160)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_item_owner_on_comment on public.item_comments;
create trigger trg_notify_item_owner_on_comment
  after insert on public.item_comments
  for each row
  execute function public.notify_item_owner_on_comment();

-- 5. Görsel Yükleme için Storage Bucket (item-images)
insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read access for item images" on storage.objects;
create policy "Public read access for item images"
  on storage.objects
  for select
  using (bucket_id = 'item-images');

drop policy if exists "Authenticated users can upload item images" on storage.objects;
create policy "Authenticated users can upload item images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own item images" on storage.objects;
create policy "Users can delete their own item images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
