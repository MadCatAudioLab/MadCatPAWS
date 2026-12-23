// Configurações > Firmware: escolher o .bin, conferir e gravar (src/gravador.js faz a gravação)
import { h, run, log } from './ui.js';
import { icon } from './icons.js';
import { store } from './store.js';
import { deviceFilters } from './devices.js';
import { examinar, gravar, gravacao, PLACA_MK60 } from './gravador.js';

const ETAPAS = {
  entrar: 'Preparando o teclado…', gravar: 'Gravando…', validar: 'Conferindo…', voltar: 'Reiniciando o teclado…', pronto: 'Pronto!',
};
const segura = (e) => { e.preventDefault(); e.returnValue = ''; };

export function painelFirmware() {
  let bin = null, placa = 0; // código do modelo: o do arquivo tem de ser o que o teclado informa
  const entrada = h('input', { type: 'file', accept: '.bin', hidden: true, onChange: () => { abrir(entrada.files[0]); entrada.value = ''; } });
  const solta = h('div', { class: 'solta', onClick: () => entrada.click() }, icon('Upload', 24), h('div', {}, 'Escolha o arquivo .bin ou solte-o aqui'));
  const corpo = h('div', {});
  for (const ev of ['dragover', 'dragleave', 'drop']) {
    solta.addEventListener(ev, (e) => { e.preventDefault(); solta.classList.toggle('em', ev === 'dragover'); if (ev === 'drop') abrir(e.dataTransfer.files[0]); });
  }

  async function abrir(arq) {
    if (!arq) return;
    bin = null;
    try {
      const dados = new Uint8Array(await arq.arrayBuffer());
      placa = Number(store.info.boardId) >>> 0;
      if (!placa) throw new Error('O teclado não informou o modelo. Reconecte e tente de novo.');
      const f = examinar(dados, placa);
      bin = dados;
      log(`Firmware escolhido: ${arq.name}, ${f.tamanho} bytes, id ${f.id}, ${f.nome ?? 'desconhecido'}`);
      corpo.replaceChildren(h('div', {},
        h('h3', { style: { margin: '16px 0 4px' } }, f.nome ?? 'Versão não reconhecida'),
        h('p', { class: 'muted small' }, `${arq.name} · arquivo íntegro, feito para este modelo de teclado`),
        f.nome ? null : h('p', { class: 'warn' }, 'O arquivo está íntegro, mas não é uma das versões que o app conhece. Grave só se souber de onde ele veio.'),
        placa === PLACA_MK60 ? null : h('p', { class: 'warn' }, `Por enquanto, a gravação só foi testada de verdade no MK60. Neste modelo (${store.dev.productName}), o app confere o arquivo e a placa, mas ninguém confirmou ainda. Não sabemos recuperar um teclado que não liga mais.`),
        h('p', {}, 'Leva cerca de 10 segundos. Não tire o cabo nem feche a página até terminar.'),
        h('div', { class: 'acoes' }, h('button', { onClick: comecar }, 'Gravar no teclado')),
      ));
    } catch (e) {
      corpo.replaceChildren(h('p', { class: 'erro' }, String(e?.message || e)));
    }
  }

  async function comecar() {
    if (!bin || gravacao.ativa) return;
    if (placa !== PLACA_MK60 && !confirm(`Este teclado é um ${store.dev.productName}, que ainda não foi testado. Se a gravação falhar, ele pode parar de funcionar e não sabemos recuperá-lo.\n\nGravar mesmo assim?`)) return;
    const titulo = h('h3', { style: { fontSize: '18px' } }), pct = h('div', { class: 'pct' }, '0%'), barra = h('progress', { max: 1, value: 0 });
    const nota = h('p', { class: 'muted' }, 'Não tire o cabo nem feche esta página.'), acoes = h('div', { class: 'acoes', style: { display: 'flex', gap: '10px', justifyContent: 'center' } });
    const tela = h('div', { class: 'gravando' }, h('div', { class: 'caixa' }, titulo, pct, barra, nota, acoes));
    const passo = (etapa, f) => { titulo.textContent = ETAPAS[etapa]; barra.value = f; pct.textContent = `${Math.floor(f * 100)}%`; };
    // o Chrome só mostra a lista de teclados depois de um clique
    const escolher = () => new Promise((ok) => {
      const b = h('button', { onClick: async () => { b.remove(); try { await store.hid.requestDevice({ filters: deviceFilters }); } catch {} ok(); } }, 'Escolher o teclado');
      nota.textContent = 'O navegador precisa de permissão para continuar. Clique e escolha o teclado na lista.';
      acoes.replaceChildren(b);
    }).then(() => { nota.textContent = 'Não tire o cabo nem feche esta página.'; });

    document.body.append(tela);
    passo('entrar', 0);
    await run('fila', async () => {}); // espera o comando que estiver em andamento
    gravacao.ativa = true;
    addEventListener('beforeunload', segura);
    const t = Date.now();
    let erro = null, fim = null;
    try {
      const lista = store.hid === navigator.hid ? store.dev.data : (await store.hid.getDevices())[0];
      try { await store.kb.closeDevice(); } catch {}
      // numa nova tentativa o teclado já é outro objeto para o navegador
      const atual = (await store.hid.getDevices()).find((d) => d.vendorId === lista.vendorId && d.productId === lista.productId && d.collections?.some((c) => c.usagePage === 0xffb0)) ?? lista;
      fim = await gravar({ hid: store.hid, dev: atual, bin, placa, passo, escolher });
      log(`Firmware gravado em ${((Date.now() - t) / 1000).toFixed(1)} s. Versão informada: ${fim?.versao}`);
    } catch (e) { erro = e; log('Gravação do firmware:', String(e?.message || e), `(etapa: ${e?.etapa})`); }
    gravacao.ativa = false;
    removeEventListener('beforeunload', segura);

    const reconectar = () => { tela.remove(); store.reconectar(); };
    if (!erro) {
      nota.textContent = 'Firmware gravado e conferido. A calibração continua salva: não precisa refazer. Se alguma tecla responder diferente, recalibre em Performance > Calibration.';
      acoes.replaceChildren(h('button', { onClick: reconectar }, 'Continuar'));
      return;
    }
    titulo.textContent = 'Não deu certo';
    nota.textContent = erro.message + ({
      gravacao: ' O teclado pode ficar sem digitar até receber um firmware inteiro. Mantenha o cabo ligado e tente de novo.',
      depois: ' Tire e ponha o cabo, depois conecte de novo.',
    }[erro.etapa] ?? '');
    acoes.replaceChildren(...[
      erro.etapa === 'depois' ? null : h('button', { onClick: () => { tela.remove(); comecar(); } }, 'Tentar de novo'),
      h('button', { class: 'ghost', onClick: reconectar }, 'Fechar'),
    ].filter(Boolean));
  }

  return h('div', { class: 'panel painel-fw' }, h('h3', {}, 'Gravar firmware'), entrada, solta, corpo);
}
