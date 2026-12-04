-- خزانتي: الحسابات والأصدقاء والمشاركة. كل جدول عليه RLS؛ لا شي يُقرأ إلا لصاحبه أو لمن شورك معه.
create extension if not exists citext;

-- ===== الملفات الشخصية =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
-- أي مسجّل يقدر يبحث ويشوف الاسم فقط (لا إيميل هنا)
create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, lower(coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8))),
          coalesce(new.raw_user_meta_data->>'username', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ===== الصداقات =====
create table public.friendships (
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
-- زوج واحد فقط بغض النظر عن الاتجاه
create unique index friendships_pair on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
alter table public.friendships enable row level security;
create policy fr_read on public.friendships for select to authenticated using (auth.uid() in (requester_id, addressee_id));
create policy fr_insert on public.friendships for insert to authenticated with check (requester_id = auth.uid() and status = 'pending');
create policy fr_accept on public.friendships for update to authenticated using (addressee_id = auth.uid()) with check (addressee_id = auth.uid() and status = 'accepted');
create policy fr_delete on public.friendships for delete to authenticated using (auth.uid() in (requester_id, addressee_id));

create function public.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friendships f where f.status = 'accepted' and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a)));
$$;

-- ===== المشاركات =====
create table public.shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  payload jsonb not null check (pg_column_size(payload) < 200000),
  created_at timestamptz not null default now()
);
create table public.share_recipients (
  share_id uuid not null references public.shares(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (share_id, user_id)
);
alter table public.shares enable row level security;
alter table public.share_recipients enable row level security;

create function public.can_see_share(sid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shares s where s.id = sid and s.owner_id = auth.uid())
      or exists (select 1 from public.share_recipients r where r.share_id = sid and r.user_id = auth.uid());
$$;
create policy shares_insert on public.shares for insert to authenticated with check (owner_id = auth.uid());
create policy shares_read on public.shares for select to authenticated using (public.can_see_share(id));
create policy shares_delete_owner on public.shares for delete to authenticated using (owner_id = auth.uid());
-- المرسل فقط يضيف مستلمين، وللأصدقاء المقبولين فقط
create policy sr_insert on public.share_recipients for insert to authenticated with check (
  exists (select 1 from public.shares s where s.id = share_id and s.owner_id = auth.uid()) and public.are_friends(auth.uid(), user_id));
create policy sr_read on public.share_recipients for select to authenticated using (user_id = auth.uid() or exists (select 1 from public.shares s where s.id = share_id and s.owner_id = auth.uid()));
-- المستلم يقدر يشيل المشاركة من صندوقه (لا يحذفها عند غيره)
create policy sr_delete_self on public.share_recipients for delete to authenticated using (user_id = auth.uid());

-- ===== صور المشاركات (خاصة) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shares', 'shares', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
-- المسار: {share_id}/{key}
create policy shares_obj_read on storage.objects for select to authenticated using (bucket_id = 'shares' and public.can_see_share(((storage.foldername(name))[1])::uuid));
create policy shares_obj_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'shares' and exists (select 1 from public.shares s where s.id = ((storage.foldername(name))[1])::uuid and s.owner_id = auth.uid()));
create policy shares_obj_delete on storage.objects for delete to authenticated using (
  bucket_id = 'shares' and exists (select 1 from public.shares s where s.id = ((storage.foldername(name))[1])::uuid and s.owner_id = auth.uid()));
