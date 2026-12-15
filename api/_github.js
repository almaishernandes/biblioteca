const API = 'https://api.github.com';

function env(name) {
  const v = process.env[name];
  if (!v) throw new Error(`variável de ambiente ${name} não configurada`);
  return v;
}

// Login temporariamente desativado a pedido do usuário (sem ADMIN_PASSWORD configurada).
export function checkAuth() {
  return true;
}

function repoInfo() {
  const [owner, repo] = env('GITHUB_REPO').split('/');
  return { owner, repo, branch: process.env.GITHUB_BRANCH || 'main' };
}

async function gh(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${env('GITHUB_TOKEN')}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {}),
    },
  });
  return res;
}

function friendlyError(status, message) {
  if (status === 403 && /resource not accessible/i.test(message || '')) {
    return 'O token do GitHub (GITHUB_TOKEN) não tem permissão para gravar neste repositório. Gere um novo token com acesso de escrita (Contents: Read and write) a este repositório e atualize a variável de ambiente na Vercel.';
  }
  if (status === 401) {
    return 'O token do GitHub (GITHUB_TOKEN) é inválido ou expirou. Gere um novo e atualize a variável de ambiente na Vercel.';
  }
  return message;
}

export const COLLECTIONS = ['livros', 'gotas'];

export function contentDir(collection) {
  return `src/content/${collection}`;
}

export async function listFiles(collection) {
  const { owner, repo, branch } = repoInfo();
  const res = await gh(`/repos/${owner}/${repo}/contents/${contentDir(collection)}?ref=${branch}`);
  if (res.status === 404) return [];
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(friendlyError(res.status, err.message) || `erro ao listar (${res.status})`);
  }
  const list = await res.json();
  return list.filter((f) => f.name.endsWith('.md'));
}

export async function getFile(collection, slug) {
  const { owner, repo, branch } = repoInfo();
  const res = await gh(`/repos/${owner}/${repo}/contents/${contentDir(collection)}/${slug}.md?ref=${branch}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(friendlyError(res.status, err.message) || `erro ao ler arquivo (${res.status})`);
  }
  const json = await res.json();
  const content = Buffer.from(json.content, 'base64').toString('utf-8');
  return { sha: json.sha, content };
}

export async function putFile(collection, slug, content, sha) {
  const { owner, repo, branch } = repoInfo();
  const res = await gh(`/repos/${owner}/${repo}/contents/${contentDir(collection)}/${slug}.md`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `admin: atualiza ${collection}/${slug}.md`,
      content: Buffer.from(content, 'utf-8').toString('base64'),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(friendlyError(res.status, err.message) || `erro ao salvar (${res.status})`);
  }
  return res.json();
}

export async function deleteFile(collection, slug, sha) {
  const { owner, repo, branch } = repoInfo();
  const res = await gh(`/repos/${owner}/${repo}/contents/${contentDir(collection)}/${slug}.md`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `admin: remove ${collection}/${slug}.md`,
      sha,
      branch,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(friendlyError(res.status, err.message) || `erro ao excluir (${res.status})`);
  }
}
