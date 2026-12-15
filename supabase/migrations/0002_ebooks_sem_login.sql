-- Saberes: remove a exigência de login do Supabase Auth para gerenciar
-- e-books, para ficar igual ao resto do admin (sem senha, a pedido do usuário).

drop policy if exists "Only admin can insert ebooks" on public.saberes_ebooks;
drop policy if exists "Only admin can update ebooks" on public.saberes_ebooks;
drop policy if exists "Only admin can delete ebooks" on public.saberes_ebooks;

create policy "Anyone can insert ebooks"
  on public.saberes_ebooks for insert
  with check (true);

create policy "Anyone can update ebooks"
  on public.saberes_ebooks for update
  using (true);

create policy "Anyone can delete ebooks"
  on public.saberes_ebooks for delete
  using (true);

drop policy if exists "Only admin can upload saberes ebook files" on storage.objects;
drop policy if exists "Only admin can update saberes ebook files" on storage.objects;
drop policy if exists "Only admin can delete saberes ebook files" on storage.objects;

create policy "Anyone can upload saberes ebook files"
  on storage.objects for insert
  with check (bucket_id = 'saberes-arquivos');

create policy "Anyone can update saberes ebook files"
  on storage.objects for update
  using (bucket_id = 'saberes-arquivos');

create policy "Anyone can delete saberes ebook files"
  on storage.objects for delete
  using (bucket_id = 'saberes-arquivos');

notify pgrst, 'reload schema';
