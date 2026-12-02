create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  title varchar(120) not null,
  description varchar(500) not null default '',
  image_url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gallery_images_created_at_idx
  on public.gallery_images (created_at desc);
