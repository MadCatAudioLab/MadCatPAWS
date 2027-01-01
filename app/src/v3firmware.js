// Terceira família: tela de gravar firmware. Só no FUN60 Pro (2304) com o firmware 3.09, e em teclado parado no modo de gravação. Teste: ?demo&v3=fun60pro ; &falha=soma | cabo | sumiu | permissao ; &recuperar
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { store } from './store.js';
import { gravacao } from './gravador.js';
import { GRAVADOR_V3, MODELO_PRO, examinarFw, gravarFw, filtrosBootV3 } from './v3gravador.js';

export const mostraFirmwareV3 = (t) => GRAVADOR_V3 && t.candidato && t.info.id === MODELO_PRO;
const ETAPAS = { entrar: 'Preparando o teclado…', gravar: 'Gravando…', validar: 'Conferindo…', voltar: 'Reiniciando o teclado…', pronto: 'Pronto!' };
const segura = (e) => { e.preventDefault(); e.returnValue = ''; };
const NORMAL = { vendorId: 0x3151, productId: 0x5030, usagePage: 0xffff };

// t = teclado ligado normalmente; dev = teclado parado no modo de gravação
export function painelFirmwareV3({ t = null, dev = null, antes = async () => {}, sair = null }) {
  let f = null, avisado = false;
  const entrada = h('input', { type: 'file', accept: '.bin,.pacote', hidden: true, onChange: () => { abrir(entrada.files[0]); entrada.value = ''; } });
  const solta = h('div', { class: 'solta', onClick: () => entrada.click() }, icon('Upload', 24), h('div', {}, 'Escolha o arquivo .bin ou .pacote, ou solte-o aqui')), corpo = h('div', {});
  for (const ev of ['dragover', 'dragleave', 'drop']) solta.addEventListener(ev, (e) => { e.preventDefault(); solta.classList.toggle('em', ev === 'dragover'); if (ev === 'drop') abrir(e.dataTransfer.files[0]); });

  async function abrir(arq) {
    if (!arq) return;
    f = null;
    try {
      f = await examinarFw(new Uint8Array(await arq.arrayBuffer()));
      log(`Firmware escolhido: ${arq.name}, ${f.bin.length} bytes, ${f.nome}`);
      corpo.replaceChildren(h('div', {}, h('h3', { style: { margin: '16px 0 4px' } }, f.nome), h('p', { class: 'muted small' }, `${arq.name} · arquivo íntegro, feito para o FUN60 Pro`),
        f.teste && h('p', { class: 'warn' }, 'Este firmware modificado só foi testado em simulador, nunca num teclado. Grave antes o oficial, para saber que a gravação funciona no seu.'),
        f.semVolta && h('p', { class: 'warn' }, 'Se ele for gravado inteiro e mesmo assim travar ao ligar, não há volta pelo cabo: só abrindo o teclado.'),
        h('p', {}, 'A gravação apaga os ajustes do teclado (teclas, luz, curso e macros), mas não a calibração. Exporte seus perfis antes.'),
        h('p', {}, 'Depois de começar, o teclado só volta a digitar com a gravação completa. Não tire o cabo nem feche a página, e tenha outro teclado por perto.'),
        h('div', { class: 'acoes' }, h('button', { 'data-gravar': '', onClick: comecar }, 'Gravar no teclado'))));
    } catch (e) { corpo.replaceChildren(h('p', { class: 'erro' }, String(e?.message || e))); }
  }

  async function comecar() {
    if (!f || gravacao.ativa) return;
    if (!avisado && !confirm(t ? 'A gravação pelo app nunca foi feita num FUN60 Pro de verdade: só em simulador. Se ela falhar, o teclado fica sem digitar até receber um firmware inteiro, e dá para tentar de novo por aqui. Tenha à mão o firmware oficial 3.09 (.pacote ou .bin).\n\nGravar mesmo assim?'
      : 'Neste modo o teclado não diz qual modelo é. Só continue se ele for o MonsGeek FUN60 Pro, só com cabo. Num FUN60 Ultra ou em outro teclado, este firmware não serve.\n\nÉ o FUN60 Pro?')) return;
    avisado = true;
    const titulo = h('h3', { style: { fontSize: '18px' } }), pct = h('div', { class: 'pct' }, '0%'), barra = h('progress', { max: 1, value: 0 });
    const nota = h('p', { class: 'muted' }, 'Não tire o cabo nem feche esta página.'), acoes = h('div', { class: 'acoes', style: { display: 'flex', gap: '10px', justifyContent: 'center' } });
    const tela = h('div', { class: 'gravando' }, h('div', { class: 'caixa' }, titulo, pct, barra, nota, acoes));
    const passo = (etapa, x) => { titulo.textContent = ETAPAS[etapa]; barra.value = x; pct.textContent = `${Math.floor(x * 100)}%`; };
    const escolher = () => new Promise((ok) => {
      const b = h('button', { onClick: async () => { b.remove(); try { await store.hid.requestDevice({ filters: [...filtrosBootV3, NORMAL] }); } catch {} ok(); } }, 'Escolher o teclado');
      nota.textContent = 'O navegador precisa de permissão para continuar. Clique e escolha o teclado na lista.';
      acoes.replaceChildren(b);
    }).then(() => { nota.textContent = 'Não tire o cabo nem feche esta página.'; });

    document.body.append(tela); passo('entrar', 0);
    gravacao.ativa = true; addEventListener('beforeunload', segura);
    const inicio = Date.now(); let erro = null;
    try {
      if (t) { await antes(); await t.fila; await t.fechar(); }
      const atual = t && ((await store.hid.getDevices()).find((d) => d.vendorId === t.dev.vendorId && d.productId === t.dev.productId && d.collections?.some((c) => c.usagePage === 0xffff && c.usage === 2)) ?? t.dev);
      const r = await gravarFw({ hid: store.hid, dev: atual ?? dev, arquivo: f.bin, passo, escolher });
      log(`Firmware gravado em ${((Date.now() - inicio) / 1000).toFixed(1)} s. Versão informada: ${r.versao}`);
    } catch (e) { erro = e; log('Gravação do firmware:', String(e?.message || e), `(etapa: ${e?.etapa})`); }
    gravacao.ativa = false; removeEventListener('beforeunload', segura);

    const reconectar = () => { tela.remove(); store.reconectar(); };
    if (!erro) { nota.textContent = 'Firmware gravado e conferido.'; acoes.replaceChildren(h('button', { onClick: reconectar }, 'Continuar')); return; }
    titulo.textContent = 'Não deu certo';
    nota.textContent = erro.message + ({ gravacao: ' O teclado continua no modo de gravação e não digita até receber um firmware inteiro. Tire e ponha o cabo, espere uns segundos e clique em Tentar de novo.', depois: ' Tire e ponha o cabo e conecte de novo. Se ele aparecer no modo de gravação, grave o oficial.' }[erro.etapa] ?? '');
    acoes.replaceChildren(...[erro.etapa === 'depois' ? null : h('button', { onClick: () => { tela.remove(); comecar(); } }, 'Tentar de novo'), h('button', { class: 'ghost', onClick: reconectar }, 'Fechar')].filter(Boolean));
  }
  return h('div', { class: 'panel painel-fw' }, h('h3', {}, 'Gravar firmware'),
    h('p', { class: 'muted small' }, 'Só para o MonsGeek FUN60 Pro, só com cabo. Aceita o oficial 3.09 e os MadCatPAWS feitos a partir dele.'), entrada, solta, corpo,
    sair && h('div', { class: 'acoes' }, h('button', { class: 'ghost', onClick: sair }, 'Voltar')));
}
