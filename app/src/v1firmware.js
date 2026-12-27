// Família antiga (v1): tela de gravar firmware. Só no WIN 60 e no WIN 68 HE MAX, com a chave MadCat (ou o nosso firmware), e em teclado parado no modo de gravação. Teste: ?demo&v1&gravador.
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { store } from './store.js';
import { gravacao } from './gravador.js';
import { filtros } from './familia.js';
import { ligadaV1 } from './v1paws.js';
import { GRAVADOR_V1, examinarV1, gravarV1 } from './v1gravador.js';
import { modeloV1 } from './v1modelos.js';

const url = new URLSearchParams(location.search), DEMO = url.has('demo') && url.has('gravador');
// quem parou no meio de uma gravação vê a tela mesmo com a chave desligada: sem ela o teclado não volta a digitar
export const mostraFirmwareV1 = (t) => (GRAVADOR_V1 || DEMO) && (t.info.gravando || (modeloV1(t) && ligadaV1(t)));
const ETAPAS = { entrar: 'Preparando o teclado…', apagar: 'Preparando o teclado…', gravar: 'Gravando…', validar: 'Conferindo…', voltar: 'Reiniciando o teclado…', pronto: 'Pronto!' };
const segura = (e) => { e.preventDefault(); e.returnValue = ''; };

export function painelFirmwareV1(t, { antes = async () => {} } = {}) {
  const modelo = modeloV1(t) ?? { nome: 'teclado desta família', exe: 'do fabricante' };
  let bin = null, f = null, alvo = null, parado = false; // alvo: placa e série vistas antes de o teclado reiniciar, para uma nova tentativa
  const entrada = h('input', { type: 'file', accept: '.bin', hidden: true, onChange: () => { abrir(entrada.files[0]); entrada.value = ''; } });
  const solta = h('div', { class: 'solta', onClick: () => entrada.click() }, icon('Upload', 24), h('div', {}, 'Escolha o arquivo .bin ou solte-o aqui')), corpo = h('div', {});
  for (const ev of ['dragover', 'dragleave', 'drop']) solta.addEventListener(ev, (e) => { e.preventDefault(); solta.classList.toggle('em', ev === 'dragover'); if (ev === 'drop') abrir(e.dataTransfer.files[0]); });

  async function abrir(arq) {
    if (!arq) return;
    bin = null;
    try {
      const dados = new Uint8Array(await arq.arrayBuffer());
      f = await examinarV1(dados, t.info.placa); bin = dados;
      log(`Firmware escolhido: ${arq.name}, ${dados.length} bytes, ${f.nome}`);
      corpo.replaceChildren(h('div', {}, h('h3', { style: { margin: '16px 0 4px' } }, f.nome), h('p', { class: 'muted small' }, `${arq.name} · arquivo íntegro, feito para este modelo de teclado`),
        f.teste && h('p', { class: 'warn' }, 'Este firmware modificado só foi testado em simulador. Grave antes o oficial, para saber que a gravação funciona no seu teclado.'),
        h('p', {}, 'Depois de começar, o teclado só volta a digitar com a gravação completa. Não tire o cabo nem feche a página, e tenha outro teclado por perto.'),
        h('div', { class: 'acoes' }, h('button', { onClick: comecar }, 'Gravar no teclado'))));
    } catch (e) { corpo.replaceChildren(h('p', { class: 'erro' }, String(e?.message || e))); }
  }

  async function comecar() {
    if (!bin || gravacao.ativa) return;
    if (!alvo && !confirm(`A gravação pelo app ainda não foi feita num ${modelo.nome} de verdade; os comandos são os mesmos que o hub oficial usou para gravar um WIN 68 HE MAX. Se ela falhar, o teclado fica sem digitar até receber um firmware inteiro. Tenha à mão o atualizador oficial (${modelo.exe}). ${modelo.leds === 61 ? 'Ele já recuperou um teclado parado nesse modo.' : 'O do WIN 60 HE MAX, que é igual a este por dentro, já recuperou um teclado parado nesse modo; o deste modelo ainda não foi provado.'}\n\nGravar mesmo assim?`)) return;
    const titulo = h('h3', { style: { fontSize: '18px' } }), pct = h('div', { class: 'pct' }, '0%'), barra = h('progress', { max: 1, value: 0 });
    const nota = h('p', { class: 'muted' }, 'Não tire o cabo nem feche esta página.'), acoes = h('div', { class: 'acoes', style: { display: 'flex', gap: '10px', justifyContent: 'center' } });
    const tela = h('div', { class: 'gravando' }, h('div', { class: 'caixa' }, titulo, pct, barra, nota, acoes));
    const passo = (etapa, x) => { titulo.textContent = ETAPAS[etapa]; barra.value = x; pct.textContent = `${Math.floor(x * 100)}%`; };
    // o Chrome só mostra a lista de teclados depois de um clique
    const escolher = (gravando) => new Promise((ok) => {
      const b = h('button', { onClick: async () => { b.remove(); try { await store.hid.requestDevice({ filters: filtros }); } catch {} ok(); } }, 'Escolher o teclado');
      nota.textContent = gravando ? 'O navegador precisa de permissão para continuar. Clique e escolha "Spark IAP Device" na lista: é o seu teclado, no modo de gravação.' : 'O navegador precisa de permissão para continuar. Clique e escolha o teclado na lista.';
      acoes.replaceChildren(b);
    }).then(() => { nota.textContent = 'Não tire o cabo nem feche esta página.'; });

    document.body.append(tela); passo('entrar', 0);
    gravacao.ativa = true; addEventListener('beforeunload', segura);
    const inicio = Date.now(); let erro = null, fim = null;
    try {
      await antes(); await t.fila; await t.fechar();
      // numa nova tentativa o teclado já é outro objeto para o navegador
      const { vendorId, productId } = t.dev, procurar = async () => (await store.hid.getDevices()).find((d) => d.vendorId === vendorId && d.productId === productId && d.collections?.some((c) => c.usagePage === 0xffa0 && c.usage === 1));
      let atual = await procurar();
      // parado no modo de gravação e sem permissão: o objeto antigo não serve mais, só escolhendo de novo
      if (!atual && parado) { await escolher(true); atual = await procurar(); }
      atual ??= t.dev;
      fim = await gravarV1({ hid: store.hid, dev: atual, bin, alvo, parado, passo, escolher, aoAchar: (a) => { alvo = a; } });
      log(`Firmware gravado em ${((Date.now() - inicio) / 1000).toFixed(1)} s. Versão informada: ${fim.versao}`);
    } catch (e) { erro = e; parado = e?.etapa === 'gravacao'; log('Gravação do firmware:', String(e?.message || e), `(etapa: ${e?.etapa})`); }
    gravacao.ativa = false; removeEventListener('beforeunload', segura);

    const reconectar = () => { tela.remove(); store.reconectar(); };
    if (!erro) { nota.textContent = 'Firmware gravado e conferido.'; acoes.replaceChildren(h('button', { onClick: reconectar }, 'Continuar')); return; }
    titulo.textContent = 'Não deu certo';
    nota.textContent = erro.message + ({ gravacao: ' O teclado pode ficar sem digitar até receber um firmware inteiro. Mantenha o cabo ligado e tente de novo.', depois: ' Tire e ponha o cabo, depois conecte de novo.' }[erro.etapa] ?? '');
    acoes.replaceChildren(...[erro.etapa === 'depois' ? null : h('button', { onClick: () => { tela.remove(); comecar(); } }, 'Tentar de novo'), h('button', { class: 'ghost', onClick: reconectar }, 'Fechar')].filter(Boolean));
  }
  return h('div', { class: 'panel painel-fw' }, h('h3', {}, 'Gravar firmware'), entrada, solta, corpo);
}
