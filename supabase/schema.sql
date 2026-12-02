-- TinyHabits Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Apply this SQL in your Supabase SQL Editor to enable cloud sync and contact submissions.

create table if not exists public.habits (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text,
  category text,
  icon text,
  color text default '#14B8A6',
  base_goal integer not null check (base_goal >= 1),
  current_goal integer not null check (current_goal >= 1),
  min_goal integer not null check (min_goal >= 1),
  max_goal integer not null check (max_goal >= 1),
  unit text not null default 'minutes',
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  success_streak integer not null default 0 check (success_streak >= 0),
  missed_streak integer not null default 0 check (missed_streak >= 0),
  adaptation_count integer not null default 0 check (adaptation_count >= 0),
  shrink_threshold integer not null default 2 check (shrink_threshold between 1 and 10),
  grow_threshold integer not null default 3 check (grow_threshold between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint habits_goal_bounds check (
    min_goal <= max_goal
    and base_goal between min_goal and max_goal
    and current_goal between min_goal and max_goal
  )
);

create index if not exists habits_user_id_idx on public.habits (user_id);

create table if not exists public.habit_completions (
  id uuid primary key,
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  completed boolean not null,
  goal_at_time integer not null check (goal_at_time >= 1),
  note text,
  timestamp timestamptz not null default now(),
  unique (habit_id, date)
);

create index if not exists habit_completions_user_id_idx on public.habit_completions (user_id);
create index if not exists habit_completions_habit_id_idx on public.habit_completions (habit_id);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.contact_messages enable row level security;

-- Per-user policies for habits
create policy "Users can view own habits"
  on public.habits for select
  using (auth.uid() = user_id);

create policy "Users can insert own habits"
  on public.habits for insert
  with check (auth.uid() = user_id);

create policy "Users can update own habits"
  on public.habits for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own habits"
  on public.habits for delete
  using (auth.uid() = user_id);

-- Per-user policies for habit_completions
create policy "Users can view own completions"
  on public.habit_completions for select
  using (auth.uid() = user_id);

create policy "Users can insert own completions"
  on public.habit_completions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own completions"
  on public.habit_completions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own completions"
  on public.habit_completions for delete
  using (auth.uid() = user_id);

-- Contact messages: anyone can submit; authenticated users can view their own submissions
create policy "Anyone can submit contact messages"
  on public.contact_messages for insert
  with check (true);

create policy "Users can view own contact messages"
  on public.contact_messages for select
  using (auth.uid() = user_id);
