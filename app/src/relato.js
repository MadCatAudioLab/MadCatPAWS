// "Enviar relato": erro, resultado de teste, sugestão ou teclado não reconhecido, direto do app (pedido do Victor, 25/12/2026).
// Vai para um script do Google na conta do projeto: o Log vira arquivo no Drive, uma linha na planilha e um e-mail.
// Nada sai sozinho: a pessoa vê o texto inteiro antes. O número de série é tirado aqui (e de novo no script).
import { h, linhasLog } from './ui.js';
import { icon } from './icons.js';
import { idiomaApp } from './i18n.js';

const DESTINO = 'https://script.google.com/macros/s/AKfycbzELVU4nP2OwNrKutGcIbOcG-TnWvy-ppI7Z6ZUMCaHJktt8QCtRceDFb77WZjB-J-oWA/exec';
const MAX_LOG = 2500000; // o script recusa envios acima de 3 milhões de caracteres
const ITENS = ['Teclas', 'Camada Fn', 'Curso das teclas', 'Rapid Trigger', 'Iluminação', 'Macros', 'Teclas avançadas', 'Calibração', 'Perfis', 'Exportar e importar'];
const TIPOS = [['erro', 'Erro'], ['teste', 'Resultado de teste'], ['sugestao', 'Sugestão'], ['nao_reconhecido', 'Teclado não reconhecido']];
const ORIGENS = [['oficial', 'Sim, oficial'], ['modificado', 'Não, modificado'], ['nao_sei', 'Não sei']];
const PEDE = {
  erro: 'O que aconteceu e o que você fez antes?', teste: 'Quer contar mais alguma coisa? (opcional)',
  sugestao: 'Qual é a sua ideia?', nao_reconhecido: 'Qual é a marca e o modelo do teclado, e qual programa oficial ele usa?',
};
const FALHAS = {
  grande: 'O relato ficou grande demais. Desmarque "Incluir o Log" ou baixe o relato.', limite: 'Já chegaram relatos demais hoje. Tente amanhã ou baixe o relato.',
  ocupado: 'O serviço está ocupado. Espere um pouco e tente de novo.', vazio: 'Escreva alguma coisa ou inclua o Log.',
};

// o último teclado conectado; continua valendo depois de desconectar, porque é aí que muita gente vai contar o erro
// origem: 'oficial' ou 'modificado' quando o próprio teclado respondeu; patch: a versão do nosso firmware
let teclado = {};
let versaoApp = '';
export const definirVersao = (v) => { versaoApp = v; };
export const tecladoDoRelato = (dados) => { teclado = dados; };
export const completarRelato = (dados) => { Object.assign(teclado, dados); };

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function semSerie(texto, series = []) {
  for (const s of series.map((x) => String(x ?? '').trim()).filter((x) => x.length >= 4)) {
    const b = [...new TextEncoder().encode(s)], hx = b.map((x) => x.toString(16).padStart(2, '0'));
    texto = texto.replace(new RegExp(escapar(s), 'gi'), '(removido)')
      .replace(new RegExp(hx.join('[\\s,:-]*'), 'gi'), '(removido)')
      .replace(new RegExp(`(?<!\\d)${b.join('\\s*,\\s*')}(?!\\d)`, 'g'), '"(removido)"');
  }
  return texto.replace(/("(?:sn|serie|serial|serialNumber)"\s*:\s*)(?:"[^"]*"|\[[^\]]*\])/gi, '$1"(removido)"');
}
export const vidpid = (dev) => (dev?.vendorId == null ? '' : [dev.vendorId, dev.productId].map((n) => n.toString(16).toUpperCase().padStart(4, '0')).join(':'));

function lerLog() {
  let t = semSerie(linhasLog().join(''), teclado.series);
  if (t.length > MAX_LOG) t = `${t.slice(0, 200000)}\n[... parte do meio tirada pelo tamanho ...]\n${t.slice(-(MAX_LOG - 200100))}`;
  return t;
}

export const botaoRelato = (tipo, classe = 'ghost small-btn') => h('button', { class: `${classe} botao-relato`, onClick: () => abrirRelato(tipo) }, icon('Send', 15), h('span', {}, 'Enviar relato'));

// sem tipo, nenhum vem marcado e a pessoa tem de escolher: com "Erro" já marcado, um teste em que tudo funcionou chegou como erro
export function abrirRelato(tipo = null) {
  if (document.querySelector('.relato')) return;
  const app = document.getElementById('app'), volta = document.activeElement;
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; // clicar de novo não duplica
  const log = lerLog(), estado = {};
  let enviando = false, origem = teclado.origem ?? null;

  const modelo = h('input', { type: 'text', maxlength: '120', placeholder: 'Ex.: AULA HERO 68 HE' });
  modelo.value = teclado.modelo ?? '';
  const descricao = h('textarea', { rows: '6', maxlength: '5000' });
  const contato = h('input', { type: 'text', maxlength: '120', placeholder: 'E-mail ou @ do Telegram' });
  const armadilha = h('input', { type: 'text', tabindex: '-1', autocomplete: 'off', class: 'relato-site', 'aria-hidden': 'true' });
  const levaLog = h('input', { type: 'checkbox', checked: true, onChange: () => atualizar() });
  const pergunta = h('label', { for: 'relato-descricao' }), previa = h('textarea', { class: 'relato-previa', 'aria-label': 'O que será enviado' });
  previa.readOnly = true; // textarea, e não texto comum: o tradutor da página não mexe no que vai ser enviado
  const aviso = h('p', { class: 'relato-aviso', role: 'status', hidden: true });
  descricao.id = 'relato-descricao'; modelo.id = 'relato-modelo'; contato.id = 'relato-contato';

  const botoes = TIPOS.map(([k, nome]) => h('button', { class: 'ghost', type: 'button', onClick: () => { tipo = k; dizer(''); atualizar(); } }, nome));
  const linhas = ITENS.map((nome) => {
    const ops = [['funcionou', 'Funcionou'], ['falhou', 'Falhou'], ['', 'Não testei']].map(([v, t]) => h('button', { class: 'ghost', type: 'button', 'aria-label': `${nome}: ${t}`, onClick: () => { estado[nome] = v; atualizar(); } }, t));
    ops.forEach((b, i) => { b.valor = ['funcionou', 'falhou', ''][i]; });
    return { nome, ops, el: h('div', { class: 'relato-item' }, h('span', {}, nome), h('div', { class: 'relato-ops' }, ops)) };
  });
  // sempre pergunta se o firmware é o de fábrica (pedido do Victor); se o teclado já respondeu, vem marcado
  const bOrigem = ORIGENS.map(([k, nome]) => h('button', { class: 'ghost', type: 'button', onClick: () => { origem = k; dizer(''); atualizar(); } }, nome));
  const firmware = () => {
    const v = teclado.firmware ?? '';
    if (origem === 'modificado') return teclado.patch ? `${v} + MadCatPAWS v${teclado.patch}` : `${v} (modificado)`.trim();
    return `${v}${origem === 'oficial' ? ' (oficial)' : origem === 'nao_sei' ? ' (não sabe se é o oficial)' : ''}`.trim();
  };
  const itens = h('div', { class: 'relato-itens' }, linhas.map((l) => l.el));

  const dados = () => {
    const comItens = tipo === 'erro' || tipo === 'teste', quais = (v) => (comItens ? ITENS.filter((n) => (estado[n] ?? '') === v) : []);
    return {
      id, tipo, modelo: modelo.value.trim(), vidpid: teclado.vidpid ?? '', familia: teclado.familia ?? '', firmware: firmware(), app: versaoApp,
      funcionou: quais('funcionou'), falhou: quais('falhou'), naoTestou: tipo === 'teste' ? quais('') : [],
      descricao: semSerie(descricao.value.trim(), teclado.series), contato: contato.value.trim(), idioma: idiomaApp(), navegador: navigator.userAgent, site: armadilha.value, log: levaLog.checked ? log : '',
    };
  };
  const emTexto = (d) => [['Tipo', TIPOS.find((t) => t[0] === d.tipo)?.[1]], ['Modelo', d.modelo], ['VID:PID', d.vidpid], ['Família', d.familia], ['Firmware', d.firmware], ['App', d.app],
    ['Funcionou', d.funcionou.join(', ')], ['Falhou', d.falhou.join(', ')], ['Não testou', d.naoTestou.join(', ')], ['Contato', d.contato], ['Idioma', d.idioma], ['Navegador', d.navegador]]
    .filter((x) => x[1]).map((x) => x.join(': ')).join('\n') + `\n\n${d.descricao || '(sem descrição)'}\n${d.log ? `\n===== Log =====\n${d.log}` : ''}`;

  function atualizar() {
    botoes.forEach((b, i) => { const on = TIPOS[i][0] === tipo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    bOrigem.forEach((b, i) => { const on = ORIGENS[i][0] === origem; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    pergunta.textContent = PEDE[tipo] ?? 'Descrição';
    itens.hidden = tipo !== 'erro' && tipo !== 'teste';
    for (const l of linhas) for (const b of l.ops) { const on = b.valor === (estado[l.nome] ?? ''); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    previa.value = emTexto(dados());
  }
  const dizer = (texto, ruim) => { aviso.hidden = !texto; aviso.textContent = texto ?? ''; aviso.classList.toggle('warn', !!ruim); };
  function baixar() {
    const url = URL.createObjectURL(new Blob([emTexto(dados())], { type: 'text/plain' }));
    h('a', { href: url, download: 'relato-madcatpaws.txt' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function enviar() {
    if (enviando) return;
    const d = dados();
    if (!tipo) { dizer('Escolha o tipo do relato: erro, resultado de teste, sugestão ou teclado não reconhecido.', true); return botoes[0].focus(); }
    if (!origem && (tipo === 'erro' || tipo === 'teste')) { dizer('Diga se o firmware é o de fábrica. Se não souber, escolha Não sei.', true); return bOrigem[0].focus(); }
    if (tipo !== 'teste' && !d.descricao) { dizer('Escreva o que aconteceu antes de enviar.', true); return descricao.focus(); }
    if (tipo === 'teste' && !d.funcionou.length && !d.falhou.length && !d.descricao) return dizer('Marque pelo menos um item que você testou.', true);
    enviando = true; bEnviar.disabled = true; dizer('Enviando…');
    const corte = new AbortController(), relogio = setTimeout(() => corte.abort(), 60000);
    let r;
    try {
      // text/plain: assim o navegador manda direto, sem a consulta prévia que o script do Google não responde
      r = await (await fetch(DESTINO, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), signal: corte.signal })).json();
    } catch { r = { ok: false }; }
    clearTimeout(relogio); enviando = false; bEnviar.disabled = false;
    if (!r?.ok) return dizer(FALHAS[r?.erro] ?? 'Não foi possível enviar. Confira a internet e tente de novo, ou baixe o relato.', true);
    tela.querySelector('.relato-corpo').replaceWith(h('div', { class: 'relato-fim' }, icon('Check', 40), h('h2', {}, 'Relato enviado. Obrigado!'), h('p', { class: 'muted' }, 'Ele ajuda a corrigir o app e a confirmar quais teclados funcionam.'), h('button', { onClick: fechar }, 'Voltar ao app')));
    tela.querySelector('.relato-fim button').focus();
  }
  function fechar() { tela.remove(); app.inert = false; removeEventListener('keydown', tecla, true); volta?.focus?.(); }
  const tecla = (e) => { if (e.key === 'Escape' && !enviando) { e.preventDefault(); fechar(); } };

  const bEnviar = h('button', { onClick: enviar }, icon('Send', 16), h('span', {}, 'Enviar'));
  const info = [teclado.familia, teclado.vidpid, teclado.firmware && `firmware ${teclado.firmware}`, `app ${versaoApp}`].filter(Boolean).join(' · ');
  const tela = h('section', { class: 'relato', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'relato-titulo' },
    h('header', { class: 'relato-topo' }, h('button', { class: 'ghost', onClick: fechar }, 'Voltar'), h('h2', { id: 'relato-titulo' }, 'Enviar relato'), h('span', { class: 'muted small' }, info)),
    h('div', { class: 'relato-corpo' },
      h('div', { class: 'panel relato-form' },
        h('div', { class: 'relato-campo' }, h('span', { id: 'relato-tipo' }, 'O que você quer enviar?'), h('div', { class: 'relato-tipos', role: 'group', 'aria-labelledby': 'relato-tipo' }, botoes)),
        h('div', { class: 'relato-campo' }, h('label', { for: 'relato-modelo' }, 'Teclado'), modelo),
        h('div', { class: 'relato-campo' }, h('span', { id: 'relato-origem' }, 'O firmware é o de fábrica?'), h('div', { class: 'relato-tipos', role: 'group', 'aria-labelledby': 'relato-origem' }, bOrigem), teclado.origem ? h('span', { class: 'muted small' }, 'Marcado com a resposta do teclado.') : null),
        itens,
        h('div', { class: 'relato-campo' }, pergunta, descricao),
        h('div', { class: 'relato-campo' }, h('label', { for: 'relato-contato' }, 'Contato (opcional, só para responder você)'), contato),
        armadilha),
      h('div', { class: 'panel relato-ver' },
        h('h3', {}, 'O que será enviado'),
        h('p', { class: 'muted small' }, 'Só isto, e só quando você clicar em Enviar. O número de série do teclado já foi tirado.'),
        h('label', { class: 'toggle' }, levaLog, h('span', { class: 'track' }), 'Incluir o Log'),
        previa, aviso,
        h('div', { class: 'row' }, h('button', { class: 'ghost', onClick: baixar }, icon('Download', 16), h('span', {}, 'Baixar relato')), bEnviar))));
  tela.addEventListener('input', () => { dizer(''); atualizar(); });
  atualizar();
  document.body.append(tela);
  app.inert = true;
  addEventListener('keydown', tecla, true);
  (tela.querySelector('.relato-tipos .on') ?? botoes[0]).focus();
}
