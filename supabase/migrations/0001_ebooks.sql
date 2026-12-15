-- Saberes: tabela de e-books + bucket de PDFs
-- Usa o projeto Supabase "InstitutoHernandes" (próprio do Instituto). Nomes
-- prefixados com "saberes_" / "saberes-" para não colidir com tabelas e
-- buckets de outros apps que porventura usem o mesmo projeto.

create table if not exists public.saberes_ebooks (
  slug text primary key,
  titulo text not null,
  subtitulo text not null default '',
  categoria text not null default '',
  descricao_curta text not null default '',
  disponivel boolean not null default true,
  external_url text,
  capa_url text,
  ordem integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.saberes_ebooks enable row level security;

create policy "Ebooks are viewable by everyone"
  on public.saberes_ebooks for select
  using (true);

create policy "Only admin can insert ebooks"
  on public.saberes_ebooks for insert
  with check ((auth.jwt() ->> 'email') = 'almaishernandes@gmail.com');

create policy "Only admin can update ebooks"
  on public.saberes_ebooks for update
  using ((auth.jwt() ->> 'email') = 'almaishernandes@gmail.com');

create policy "Only admin can delete ebooks"
  on public.saberes_ebooks for delete
  using ((auth.jwt() ->> 'email') = 'almaishernandes@gmail.com');

-- Bucket público para os PDFs e capas dos e-books
insert into storage.buckets (id, name, public)
values ('saberes-arquivos', 'saberes-arquivos', true)
on conflict (id) do nothing;

create policy "Saberes ebook files are viewable by everyone"
  on storage.objects for select
  using (bucket_id = 'saberes-arquivos');

create policy "Only admin can upload saberes ebook files"
  on storage.objects for insert
  with check (bucket_id = 'saberes-arquivos' and (auth.jwt() ->> 'email') = 'almaishernandes@gmail.com');

create policy "Only admin can update saberes ebook files"
  on storage.objects for update
  using (bucket_id = 'saberes-arquivos' and (auth.jwt() ->> 'email') = 'almaishernandes@gmail.com');

create policy "Only admin can delete saberes ebook files"
  on storage.objects for delete
  using (bucket_id = 'saberes-arquivos' and (auth.jwt() ->> 'email') = 'almaishernandes@gmail.com');

notify pgrst, 'reload schema';
