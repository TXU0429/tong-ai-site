-- 划词留言功能：建表 + 行级安全策略（RLS）
-- 用法：在 Supabase 项目的 SQL Editor 里整段粘贴，点 Run 执行一次即可。

create table public.annotations (
  id uuid primary key default gen_random_uuid(),
  page_path text not null,
  quote text not null,
  prefix text,
  suffix text,
  body text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text,
  created_at timestamptz not null default now()
);

create index if not exists annotations_page_path_idx
  on public.annotations (page_path);

alter table public.annotations enable row level security;

-- 给角色授予表级权限（否则即使有 RLS 策略，anon/authenticated 也读不到表）
grant select on public.annotations to anon;
grant select, insert, update, delete on public.annotations to authenticated;

-- 所有访客都能看
create policy "annotations_public_read"
  on public.annotations for select
  using (true);

-- 登录后才能写（且只能写给自己）
create policy "annotations_auth_insert"
  on public.annotations for insert
  with check (auth.uid() = user_id);

-- 只能改自己的
create policy "annotations_owner_update"
  on public.annotations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 只能删自己的
create policy "annotations_owner_delete"
  on public.annotations for delete
  using (auth.uid() = user_id);
