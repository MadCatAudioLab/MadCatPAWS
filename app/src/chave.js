// Chave MadCat (a da patinha, no topo): liga e desliga as telas das funções que só existem no firmware modificado.
// Teclado sem o patch: a chave não liga e abre o guia (aviso, passo a passo, skill e resumo). Começa sempre desligada, também com o patch (Victor, 23/12/2026); depois de ligada, o navegador lembra.
// MK60 (Victor, 26/12/2026): com o nosso patch, o app reconhece o teclado sozinho, chama de "MadCat" e habilita tudo, sem chave. São dois teclados: o MK60 de fábrica continua como era, e nele a chave só abre o guia.
// O WIN 60 HE MAX com patch (família v1) segue a mesma regra, em v1paws.js. Nos outros modelos com patch, a chave continua. Desligar só esconde as telas: o que já está salvo no teclado continua valendo.
import { h, log, toggle } from './ui.js';
import { icon } from './icons.js';
import { store } from './store.js';
import CAPTURA from './captura-bin.js?raw'; // só o texto: roda no Console do hub, nunca aqui
import { idiomaApp } from './i18n.js';
import { versaoPaws, temFuncao, outroModelo, marcadoPaws, ehModelo } from './pawsluz.js';

let versao = 0, refazer = () => {};
export const aoMudarChave = (f) => { refazer = f; };
const id = () => `madcat-${store.dev?.vendorId}-${store.dev?.productId}`;
const lembrada = () => { try { return localStorage.getItem(id()); } catch { return null; } };
const lembrar = (v) => { try { localStorage.setItem(id(), v ? '1' : '0'); } catch { ligada = v; } };
let ligada = false; // só quando o navegador não deixa guardar

export async function verPatch() {
  versao = await versaoPaws();
  log(reconhecido() ? `MK60 MadCat reconhecido: firmware MadCatPAWS v${versao}, funções habilitadas.` : versao ? `Firmware MadCatPAWS v${versao}: chave MadCat disponível.` : 'Firmware oficial: a chave MadCat precisa do patch.');
  return versao;
}
export const reconhecido = () => versao > 0 && ehModelo(); // MK60 com o nosso patch
export const madcat = (funcao = 0) => versao > 0 && (reconhecido() || ligada || lembrada() === '1') && temFuncao(funcao); // funcao: TAPHOLD, STICKYKEYS, MOUSEKEYS ou LUZ (pawsluz.js)

// liga; sem o patch, mostra o guia. Lê a versão de novo: uma resposta perdida ao conectar não pode travar a chave
export async function ligarChave() {
  if (!versao && !(await verPatch())) { abrirGuia(); return false; }
  lembrar(true); refazer();
  return true;
}
export function botaoChave() {
  if (reconhecido()) return h('span', { class: 'selo-madcat', title: `Firmware MadCatPAWS v${versao}. As funções MadCat estão habilitadas.` }, icon('PawPrint', 16), h('span', {}, 'MadCat'));
  const on = madcat();
  return h('button', {
    class: 'chave-madcat' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': 'Funções MadCat',
    title: on ? 'Funções MadCat ligadas. Desligar esconde as telas; o que está salvo no teclado continua valendo.' : 'Liga as funções que o MadCatPAWS acrescentou',
    onClick: () => { if (madcat()) { lembrar(false); refazer(); } else ligarChave(); },
  }, h('span', {}, 'MadCat'), h('span', { class: 'trilho' }, h('span', { class: 'pata' }, icon('PawPrint', 16))));
}

const FUNCOES = [
  ['Tap/hold avançado', 'tocar, segurar e toque duplo com qualquer tecla, caractere, atalho, camada Fn, perfil ou macro'],
  ['Sticky keys', 'toque no Shift, solte, e a próxima letra sai maiúscula'],
  ['Teclas de mouse', 'velocidade constante, com DPI ajustável'],
  ['Indicação de perfil', 'as teclas que você escolher acendem, piscam ou fazem um efeito ao trocar de perfil, junto da iluminação ou antes dela'],
  ['SOCD e RS corrigidos', 'a tecla certa vale sempre, mesmo muito rápido, e dá para escolher que as duas valham no fundo'],
  ['Capturar e Salvar', 'grava o padrão que está tocando no EchoRGB e o teclado passa a tocar sozinho, como iluminação ou como indicação de perfil'],
  ['Atalho de ligar a luz', 'escolha o que a tecla OnOff acende a cada toque: as duas luzes, só uma delas ou todas as opções'],
  ['Modos da Fn', 'momentary, one-shot ou toggle on/off, uma escolha por camada'],
  ['Caps Lock e camada Fn', 'cor do Caps à sua escolha, e a luz da Fn pode ser desligada'],
];
const PASSOS = [
  'Baixe a skill e adicione às skills do seu Claude, nas configurações dele.',
  'Consiga o .bin oficial 2.0.9.0 do seu MK60.', // COMO_BIN entra embaixo deste
  'Envie o .bin ao Claude e peça: "use a skill madcatpaws-mk60 neste arquivo".',
  'Grave o arquivo que ele devolver em Configurações > Gravar firmware. Guarde o oficial para voltar.',
  'Reconecte o teclado. O app o reconhece sozinho e mostra a tag MadCat, no topo.',
];

// o hub lista as versões do teclado, mas não entrega os .bin: o script baixa todas num .zip. Aprovado pelo Victor no hub (23/12/2026)
const HUB = 'https://hub.xsyd.top/keyboard';
const COMO_BIN = [
  'Copie o script abaixo. Ele só baixa os arquivos oficiais do hub num .zip: não grava nada no teclado e não envia nada.',
  'Abra o hub oficial no Chrome ou Edge e conecte o teclado lá. Não use esta aba enquanto isso.',
  'Antes de abrir a tela de firmware, aperte F12, abra a aba Console, cole o script e aperte Enter. Se o navegador bloquear, digite allow pasting, aperte Enter e cole de novo.',
  'Vá até a tela de firmware (Update/Restore). Se já estava nela, saia e entre de novo.',
  'Espere: um .zip com todas as versões do seu teclado baixa sozinho para Downloads. Se não baixar, ou para baixar de novo, clique no botão roxo no canto da página. Não precisa escolher a versão nem iniciar a gravação.',
  'Abra o .zip e pegue o .bin da versão certa; os nomes são os da lista do hub. No MK60, é o que começa com v2.0.9.0.',
  'Feche a aba do hub e recarregue esta.',
];
function comoConseguirBin() {
  const estado = h('span', { class: 'muted small', role: 'status' }), codigo = h('textarea', { readonly: true, rows: 5, 'aria-label': 'Script de captura', hidden: true }, CAPTURA);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(CAPTURA); estado.textContent = 'Copiado.'; }
    catch { codigo.hidden = false; codigo.focus(); codigo.select(); estado.textContent = 'Não deu para copiar sozinho. Aperte Ctrl+C.'; }
  };
  return h('details', { class: 'como-bin' }, h('summary', {}, 'Como conseguir o .bin oficial'),
    h('ol', {}, COMO_BIN.map((t) => h('li', {}, t))),
    h('div', { class: 'acoes' }, h('button', { class: 'ghost', onClick: copiar }, 'Copiar o script'), h('a', { class: 'link-hub', href: HUB, target: '_blank', rel: 'noopener' }, 'Abrir o hub oficial'), estado), codigo,
    h('p', { class: 'muted small' }, 'Testado só no MK60. Em outros modelos, a versão pode não aparecer na lista.'));
}

// o que o patch permite, passo a passo e downloads: no guia da chave e em Configurações. pronto() = o teclado passou a ter o patch
export function conteudoPatch(pronto = refazer) {
  const baixar = (arq) => { const a = h('a', { href: `./${arq}`, download: arq }); a.click(); };
  const nota = h('p', { class: 'muted small', role: 'status' }, 'Ligue só depois de gravar um firmware modificado neste modelo.');
  const marca = toggle({ label: 'Este teclado usa um firmware MadCatPAWS', value: marcadoPaws(), onChange: async (v) => {
    marcadoPaws(v);
    if (!(await verPatch()) && v) { marcadoPaws(false); marca.set(false); nota.className = 'warn small'; nota.textContent = 'O teclado não respondeu como um firmware MadCatPAWS. Grave o patch primeiro.'; return; }
    pronto();
  } });
  // a skill dos remendos saiu (Victor, 30/12/2026): receita, só a do MK60. Quem já gravou outro modelo ainda precisa da opção
  if (outroModelo()) return [h('p', {}, 'Hoje, o firmware modificado existe só para o MK60. O de outros modelos foi retirado em 30/12/2026. Se o seu teclado já tem um gravado, ele continua funcionando: ligue a opção abaixo.'), h('div', { class: 'outro-modelo' }, marca, nota)];
  return [
    h('h4', {}, 'O que o patch permite'),
    h('ul', { class: 'patch-funcoes' }, FUNCOES.map(([n, t]) => h('li', {}, h('b', {}, n), h('span', { class: 'muted' }, t)))),
    h('h4', {}, 'Como conseguir'),
    h('p', { class: 'warn small' }, 'Versão atual: v20, em teste. Está em uso num MK60 desde 01/01/2027, sem defeito até agora, mas nem todas as funções foram conferidas nele uma a uma.'),
    h('p', { class: 'muted small' }, 'O app não distribui firmware. Com esta skill, o seu Claude prepara o arquivo a partir do firmware oficial que você tem.'),
    h('ol', {}, PASSOS.map((t, i) => h('li', {}, h('span', {}, t), i === 1 ? comoConseguirBin() : null))),
    h('div', { class: 'acoes' },
      h('button', { onClick: () => baixar('madcatpaws-mk60.skill') }, icon('Download'), 'Baixar a skill'),
      h('button', { class: 'ghost', onClick: () => baixar(idiomaApp() === 'en' ? 'MadCatPAWS-summary.md' : 'MadCatPAWS-resumo.md') }, icon('Download'), 'Baixar o resumo do que o patch permite')),
    h('p', { class: 'muted small' }, 'Gravar firmware modificado é por sua conta. Não sabemos recuperar um teclado que não liga mais.'),
  ];
}

function abrirGuia() {
  if (document.querySelector('.guia-patch')) return;
  const fechar = () => dlg.close();
  const dlg = h('dialog', { class: 'dlg guia-patch', 'aria-labelledby': 'guia-titulo' },
    h('div', { class: 'picker-head' }, h('h3', { id: 'guia-titulo' }, icon('PawPrint', 20), h('span', {}, 'As funções MadCat precisam do patch')), h('button', { class: 'ghost', onClick: fechar }, 'Fechar')),
    h('p', {}, outroModelo() ? 'O app não encontrou o patch neste teclado.' : `Este teclado está com o firmware oficial, versão ${store.info?.appVersion ?? '—'}.`, ' ',
      h('span', {}, 'Ele funciona normalmente no app: teclas, performance, luzes, macros e perfis. As funções MadCat só existem com o patch gravado no teclado.')),
    h('div', { class: 'painel-skill' }, conteudoPatch(() => { fechar(); ligarChave(); })),
    h('button', { class: 'ghost', onClick: () => { fechar(); location.hash = '#settings'; } }, icon('Upload'), 'Ir para Gravar firmware'));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  dlg.scrollTop = 0;
}
