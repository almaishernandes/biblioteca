import * as pdfjsLib from 'pdfjs-dist';

// esbuild (usado para empacotar o admin) não resolve o sufixo `?url` do Vite,
// então o worker é carregado de um CDN na mesma versão do pacote instalado.
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

export async function gerarCapaDoPdf(file) {
  const bytes = await file.arrayBuffer();
  const documento = await pdfjsLib.getDocument({ data: bytes }).promise;
  const pagina = await documento.getPage(1);

  const escala = 2;
  const viewport = pagina.getViewport({ scale: escala });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível criar o canvas da capa');

  await pagina.render({ canvas, canvasContext: contexto, viewport }).promise;

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('Não foi possível gerar a imagem da capa');

  return new File([blob], file.name.replace(/\.pdf$/i, '.jpg'), { type: 'image/jpeg' });
}
