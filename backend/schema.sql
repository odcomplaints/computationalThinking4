-- The complete database schema of this state of the course.
-- Running it RESETS the database: every board and object is deleted.
-- Run it in the Supabase SQL Editor, or ask Claude to run it through the Supabase MCP.

drop table if exists stickers;
drop table if exists board_members;
drop table if exists objects;
drop table if exists profiles;
drop table if exists boards;

create table boards (
  id         text primary key,
  name       text not null,
  created_at timestamptz not null default now()
);

-- One table for every variant: columns a variant does not have stay empty (null).
create table objects (
  id         text primary key,
  board_id   text not null references boards(id) on delete cascade,
  type       text not null,
  x          integer not null,
  y          integer not null,
  width      integer not null,
  height     integer not null,
  text       text,
  font_size  integer,
  bold       boolean,
  color      text,
  -- Only tickets: open, doing or done, and who picked the ticket.
  status      text check (status in ('open', 'doing', 'done')),
  assignee_id uuid,
  created_at timestamptz not null default now()
);

-- Everyone who has logged in once. Supabase keeps the login itself in auth.users;
-- this table holds what the app shows, and lets us find people by email.
create table profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null unique,
  name       text not null,
  avatar_url text
);

-- An assignee who leaves the app frees the ticket again.
alter table objects add foreign key (assignee_id) references profiles(id) on delete set null;

-- n:m: a board has many members, a user is member of many boards.
-- role: a lead runs the board (turns ideas into tickets, manages members), a member contributes.
create table board_members (
  board_id text not null references boards(id) on delete cascade,
  user_id  uuid not null references profiles(id) on delete cascade,
  role     text not null default 'member' check (role in ('lead', 'member')),
  primary key (board_id, user_id)
);

-- Votes on ideas. The primary key makes sure a person sticks each emoji only once on an idea.
-- board_id is stored too, so the votes per person on a board can be counted quickly.
create table stickers (
  object_id text not null references objects(id) on delete cascade,
  board_id  text not null references boards(id) on delete cascade,
  user_id   uuid not null references profiles(id) on delete cascade,
  emoji     text not null,
  primary key (object_id, user_id, emoji)
);

-- Only the backend (with the secret key) may read and write. Without policies,
-- the Data API gives nothing to anyone holding just the publishable key.
alter table boards enable row level security;
alter table objects enable row level security;
alter table profiles enable row level security;
alter table board_members enable row level security;
alter table stickers enable row level security;
