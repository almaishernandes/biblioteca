import { useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { gerarCapaDoPdf } from './lib/capaDoPdf';
import {
  getEbooks,
  salvarEbook,
  removerEbook,
  salvarOrdemEbooks,
  enviarArquivo,
  enviarCapa,
} from './lib/ebooksStore';

function slugify(str) {
  return str
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EBOOK_VAZIO = {
  slug: '',
  titulo: '',
  subtitulo: '',
  categoria: '',
  descricaoCurta: '',
  disponivel: true,
  externalUrl: '',
  capaUrl: '',
};

function FormularioEbook({ ebook, onSalvar, onCancelar }) {
  const [form, setForm] = useState(ebook);
  const [enviando, setEnviando] = useState(false);
  const [erroUpload, setErroUpload] = useState('');
  const [arquivoNome, setArquivoNome] = useState('');
  const [enviandoCapa, setEnviandoCapa] = useState(false);
  const [erroCapa, setErroCapa] = useState('');
  const [usarPrimeiraPagina, setUsarPrimeiraPagina] = useState(true);
  const [salvando, setSalvando] = useState(false);

  function atualizar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function selecionarArquivo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroUpload('');
    setEnviando(true);
    setArquivoNome(file.name);

    const nomeSemExtensao = file.name.replace(/\.pdf$/i, '');
    const slug = form.slug.trim() || slugify(nomeSemExtensao);

    try {
      const url = await enviarArquivo(file, slug);
      setForm((f) => ({
        ...f,
        titulo: f.titulo || nomeSemExtensao,
        slug,
        externalUrl: url,
      }));

      if (usarPrimeiraPagina) {
        setEnviandoCapa(true);
        try {
          const imagemCapa = await gerarCapaDoPdf(file);
          const urlCapa = await enviarCapa(imagemCapa, slug);
          setForm((f) => ({ ...f, capaUrl: urlCapa }));
        } catch {
          setErroCapa('Não foi possível gerar a capa a partir do PDF.');
        } finally {
          setEnviandoCapa(false);
        }
      }
    } catch {
      setErroUpload('Falha ao enviar o arquivo. Verifique sua conexão e tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  async function selecionarCapa(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroCapa('');
    setEnviandoCapa(true);

    const slug = form.slug.trim() || slugify(form.titulo) || `ebook-${Date.now()}`;

    try {
      const url = await enviarCapa(file, slug);
      setForm((f) => ({ ...f, capaUrl: url }));
    } catch {
      setErroCapa('Falha ao enviar a imagem. Verifique sua conexão e tente novamente.');
    } finally {
      setEnviandoCapa(false);
    }
  }

  async function submeter(e) {
    e.preventDefault();
    setSalvando(true);
    const slug = form.slug.trim() || slugify(form.titulo);
    try {
      await onSalvar({
        ...form,
        slug,
        externalUrl: form.externalUrl?.trim() || undefined,
        capaUrl: form.capaUrl?.trim() || undefined,
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="ebooks-modal-overlay">
      <form onSubmit={submeter} className="ebooks-modal">
        <h2>{ebook.slug ? 'Editar e-book' : 'Novo e-book'}</h2>

        <label>Título
          <input required value={form.titulo} onChange={(e) => atualizar('titulo', e.target.value)} />
        </label>

        <label>Subtítulo
          <input value={form.subtitulo} onChange={(e) => atualizar('subtitulo', e.target.value)} />
        </label>

        <label>Categoria
          <input value={form.categoria} onChange={(e) => atualizar('categoria', e.target.value)} />
        </label>

        <label>Descrição curta
          <textarea rows={3} value={form.descricaoCurta} onChange={(e) => atualizar('descricaoCurta', e.target.value)} />
        </label>

        <label>Slug (opcional)
          <input value={form.slug} onChange={(e) => atualizar('slug', e.target.value)} placeholder="gerado do título" />
        </label>

        <label>Capa do e-book (imagem, opcional se usar a 1ª página do PDF)
          <input type="file" accept="image/*" onChange={selecionarCapa} />
        </label>

        <label className="checkbox-label">
          <input type="checkbox" checked={usarPrimeiraPagina} onChange={(e) => setUsarPrimeiraPagina(e.target.checked)} />
          Usar a 1ª página do PDF como capa (ao enviar o PDF abaixo)
        </label>

        {enviandoCapa && <p className="hint">Gerando/enviando capa…</p>}
        {erroCapa && <p className="erro">{erroCapa}</p>}
        {form.capaUrl && <img src={form.capaUrl} alt="Pré-visualização da capa" className="capa-preview" />}

        <label>Selecionar PDF do computador (Explorer)
          <input type="file" accept="application/pdf" onChange={selecionarArquivo} />
        </label>

        {enviando && <p className="hint">Enviando {arquivoNome}…</p>}
        {erroUpload && <p className="erro">{erroUpload}</p>}
        {!enviando && form.externalUrl && (
          <p className="hint">
            Arquivo publicado: <a href={form.externalUrl} target="_blank" rel="noreferrer">{form.externalUrl}</a>
          </p>
        )}

        <label className="checkbox-label">
          <input type="checkbox" checked={form.disponivel} onChange={(e) => atualizar('disponivel', e.target.checked)} />
          Visível no site (desmarcado = aparece como "Em breve")
        </label>

        <div className="actions">
          <button type="submit" className="btn-save" disabled={salvando || enviando}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
          <button type="button" className="btn-delete" onClick={onCancelar}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}

const Ebooks = forwardRef(function Ebooks(_props, ref) {
  const [ebooks, setEbooks] = useState([]);
  const [editando, setEditando] = useState(null);
  const [status, setStatus] = useState('');

  useImperativeHandle(ref, () => ({
    novoEbook: () => setEditando({ ...EBOOK_VAZIO }),
  }));

  useEffect(() => {
    carregarEbooks();
  }, []);

  async function carregarEbooks() {
    try {
      setEbooks(await getEbooks());
    } catch (e) {
      setStatus('Erro: ' + e.message);
    }
  }

  async function salvarEdicao(ebook) {
    const ordem = ebooks.findIndex((l) => l.slug === ebook.slug);
    try {
      await salvarEbook(ebook, ordem === -1 ? ebooks.length : ordem);
      setEditando(null);
      await carregarEbooks();
    } catch (e) {
      setStatus('Erro: ' + e.message);
    }
  }

  async function remover(slug) {
    if (!confirm('Remover este e-book da lista?')) return;
    await removerEbook(slug);
    await carregarEbooks();
  }

  async function moverOrdem(index, direcao) {
    const novoIndex = index + direcao;
    if (novoIndex < 0 || novoIndex >= ebooks.length) return;
    const nova = [...ebooks];
    [nova[index], nova[novoIndex]] = [nova[novoIndex], nova[index]];
    setEbooks(nova);
    await salvarOrdemEbooks(nova);
  }

  return (
    <div className="ebooks-panel">
      <div className="ebooks-header">
        <h2>E-Books ({ebooks.length})</h2>
      </div>

      <ul className="ebooks-list">
        {ebooks.map((ebook, index) => (
          <li key={ebook.slug}>
            {ebook.capaUrl ? <img src={ebook.capaUrl} alt="" /> : <span className="capa-vazia">📘</span>}
            <div className="info">
              <strong>{ebook.titulo}</strong>
              <span>{ebook.categoria}{!ebook.disponivel && ' · oculto (Em breve)'}</span>
            </div>
            <button onClick={() => moverOrdem(index, -1)} disabled={index === 0} title="Mover para cima">↑</button>
            <button onClick={() => moverOrdem(index, 1)} disabled={index === ebooks.length - 1} title="Mover para baixo">↓</button>
            <button onClick={() => setEditando(ebook)}>Editar</button>
            <button className="btn-delete" onClick={() => remover(ebook.slug)}>Remover</button>
          </li>
        ))}
        {ebooks.length === 0 && <li>Nenhum e-book cadastrado ainda.</li>}
      </ul>

      <div className="actions">
        <span className="status">{status}</span>
      </div>

      {editando && (
        <FormularioEbook ebook={editando} onSalvar={salvarEdicao} onCancelar={() => setEditando(null)} />
      )}
    </div>
  );
});

export default Ebooks;
