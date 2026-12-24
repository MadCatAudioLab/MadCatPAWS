// MADLIONS / FGG: tela de gravar firmware (Configurações) e de terminar uma gravação interrompida
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { store } from './store.js';
import { gravacao } from './gravador.js';
import { VID_FGG, BOOT, MODELOS } from './fggmodelos.js';
import { examinarFgg, gravarFgg, oficialFgg } from './fgggravador.js';

const ETAPAS = { entrar: 'Preparando o teclado…', gravar: 'Gravando…', pronto: 'Pronto!' }, segura = (e) => { e.preventDefault(); e.returnValue = ''; };
// pid: o modelo do teclado; no modo de gravação ele não diz qual é, e aí valem os modelos que usam aquele modo
export function painelFirmwareFgg(dev, { antes = async () => {}, sair, recuperar = false } = {}) {
  const pids = recuperar ? [...BOOT].filter(([, b]) => b.pid === dev.productId).map(([p]) => p) : [dev.productId]; let fw = null;
  const entrada = h('input', { type: 'file', accept: '.bin', hidden: true, onChange: () => { abrir(entrada.files[0]); entrada.value = ''; } }), corpo = h('div', {}), oficial = h('p', { class: 'muted small' }, 'Procurando o firmware oficial deste modelo…');
  const solta = h('div', { class: 'solta', onClick: () => entrada.click() }, icon('Upload', 24), h('div', {}, 'Escolha o arquivo .bin ou solte-o aqui'));
  for (const ev of ['dragover', 'dragleave', 'drop']) solta.addEventListener(ev, (e) => { e.preventDefault(); solta.classList.toggle('em', ev === 'dragover'); if (ev === 'drop') abrir(e.dataTransfer.files[0]); });
  oficialFgg(pids[0]).then((o) => oficial.replaceChildren(...(o ? [`Versão oficial mais nova: ${o.versao}. `, h('a', { href: o.arquivo, target: '_blank', rel: 'noopener' }, 'Baixar do fabricante')] : ['O fabricante não publicou firmware para este modelo, ou não respondeu agora.'])));

  async function abrir(arq) {
    if (!arq) return; fw = null;
    try {
      const b = new Uint8Array(await arq.arrayBuffer()), pid = pids.find((p) => p === b[2] * 256 + b[3]) ?? pids[0];
      fw = examinarFgg(b, pid); log(`Firmware escolhido: ${arq.name}, ${b.length} bytes, modelo ${fw.modelo.toString(16)}, versão ${fw.versao}`);
      corpo.replaceChildren(h('h3', { style: { margin: '16px 0 4px' } }, `${MODELOS.get(fw.modelo)?.nome ?? ''} · ${fw.versao}`), h('p', { class: 'muted small' }, `${arq.name} · arquivo íntegro, feito para este modelo de teclado`),
        h('p', { class: 'warn' }, 'Esta gravação segue os mesmos pacotes do programa oficial, mas ainda não foi testada num teclado de verdade. Se puder, prefira o programa oficial.'),
        h('p', {}, 'Depois de começar, o teclado só volta a digitar com a gravação completa. Não tire o cabo nem feche a página, e tenha outro teclado por perto.'),
        h('div', { class: 'acoes' }, h('button', { onClick: comecar }, 'Gravar no teclado')));
    } catch (e) { corpo.replaceChildren(h('p', { class: 'erro' }, String(e?.message || e))); }
  }
  async function comecar() {
    if (!fw || gravacao.ativa || !confirm('A gravação nesta família ainda está em teste. Se ela falhar, o teclado pode parar de funcionar.\n\nGravar mesmo assim?')) return;
    const titulo = h('h3', { style: { fontSize: '18px' } }), pct = h('div', { class: 'pct' }, '0%'), barra = h('progress', { max: 1, value: 0 }), nota = h('p', { class: 'muted' }, 'Não tire o cabo nem feche esta página.'), acoes = h('div', { class: 'acoes', style: { display: 'flex', gap: '10px', justifyContent: 'center' } });
    const tela = h('div', { class: 'gravando' }, h('div', { class: 'caixa' }, titulo, pct, barra, nota, acoes)), passo = (e, x) => { titulo.textContent = ETAPAS[e]; barra.value = x; pct.textContent = `${Math.floor(x * 100)}%`; };
    const escolher = () => new Promise((ok) => { const b = h('button', { onClick: async () => { b.remove(); try { await store.hid.requestDevice({ filters: [{ vendorId: VID_FGG, productId: fw.boot, usagePage: 0xff, usage: 1 }] }); } catch {} ok(); } }, 'Escolher o teclado'); nota.textContent = 'O navegador precisa de permissão para continuar. Clique e escolha o teclado na lista.'; acoes.replaceChildren(b); }).then(() => { nota.textContent = 'Não tire o cabo nem feche esta página.'; });
    document.body.append(tela); passo('entrar', 0); gravacao.ativa = true; addEventListener('beforeunload', segura); let erro = null;
    try { await antes(); const boot = (await store.hid.getDevices()).find((d) => d.vendorId === VID_FGG && d.productId === fw.boot); await gravarFgg({ hid: store.hid, dev: boot ?? dev, fw, passo, escolher, log }); log(`Firmware ${fw.versao} enviado por inteiro.`); } catch (e) { erro = e; log('Gravação do firmware:', String(e?.message || e), `(etapa: ${e?.etapa})`); }
    gravacao.ativa = false; removeEventListener('beforeunload', segura);
    const fechar = () => { tela.remove(); sair(); };
    if (!erro) { nota.textContent = 'O arquivo inteiro foi enviado. Conecte de novo e confira a versão em Configurações.'; return acoes.replaceChildren(h('button', { onClick: fechar }, 'Continuar')); }
    titulo.textContent = 'Não deu certo'; nota.textContent = erro.message + (erro.etapa === 'gravacao' ? ' O teclado pode ficar sem digitar até receber um firmware inteiro. Mantenha o cabo ligado e tente de novo.' : '');
    acoes.replaceChildren(h('button', { onClick: () => { tela.remove(); comecar(); } }, 'Tentar de novo'), h('button', { class: 'ghost', onClick: fechar }, 'Fechar'));
  }
  return h('div', { class: 'card v3-coluna painel-fw' }, h('h3', {}, 'Gravar firmware'), oficial, entrada, solta, corpo);
}
