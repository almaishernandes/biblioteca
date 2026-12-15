import { supabase } from './supabase';

function paraEbook(row) {
  return {
    slug: row.slug,
    titulo: row.titulo,
    subtitulo: row.subtitulo,
    categoria: row.categoria,
    descricaoCurta: row.descricao_curta,
    disponivel: row.disponivel,
    externalUrl: row.external_url ?? '',
    capaUrl: row.capa_url ?? '',
  };
}

function paraRow(ebook, ordem) {
  return {
    slug: ebook.slug,
    titulo: ebook.titulo,
    subtitulo: ebook.subtitulo,
    categoria: ebook.categoria,
    descricao_curta: ebook.descricaoCurta,
    disponivel: ebook.disponivel,
    external_url: ebook.externalUrl || null,
    capa_url: ebook.capaUrl || null,
    ordem,
  };
}

export async function getEbooks() {
  const { data, error } = await supabase
    .from('saberes_ebooks')
    .select('*')
    .order('ordem', { ascending: true });
  if (error) throw error;
  return (data || []).map(paraEbook);
}

export async function salvarEbook(ebook, ordem) {
  const { error } = await supabase.from('saberes_ebooks').upsert(paraRow(ebook, ordem));
  if (error) throw error;
}

export async function removerEbook(slug) {
  const { error } = await supabase.from('saberes_ebooks').delete().eq('slug', slug);
  if (error) throw error;
}

export async function salvarOrdemEbooks(ebooks) {
  const atualizacoes = ebooks.map((ebook, index) =>
    supabase.from('saberes_ebooks').update({ ordem: index }).eq('slug', ebook.slug)
  );
  const resultados = await Promise.all(atualizacoes);
  const falha = resultados.find((r) => r.error);
  if (falha?.error) throw falha.error;
}

export async function enviarArquivo(file, slug) {
  const caminho = `${slug}-${Date.now()}.pdf`;
  const { error } = await supabase.storage
    .from('saberes-arquivos')
    .upload(caminho, file, { contentType: 'application/pdf', upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from('saberes-arquivos').getPublicUrl(caminho);
  return data.publicUrl;
}

export async function enviarCapa(file, slug) {
  const extensao = file.name.split('.').pop() || 'jpg';
  const caminho = `capas/${slug}-${Date.now()}.${extensao}`;
  const { error } = await supabase.storage
    .from('saberes-arquivos')
    .upload(caminho, file, { contentType: file.type, upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from('saberes-arquivos').getPublicUrl(caminho);
  return data.publicUrl;
}
