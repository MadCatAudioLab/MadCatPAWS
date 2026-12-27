// FUN60 Ultra e FUN60 Pro com o firmware MadCatPAWS (D7 em v3.js): camadas Fn1 e Fn2, modo da Fn, Fn própria do perfil, Windows/Mac e Restaurar teclas. Só aparece com o nosso firmware.
import { h, toggle } from './ui.js';
import { icon } from './icons.js';
import { COL, LUGARES } from './v3.js';
import { fnDe, ehFn, codigoFn } from './v3funcoes.js';
import { tipoV3 } from './v3avancadas.js';
import { FABRICAS } from './v3fun60.js';

export const seloV3 = (t) => t.paws && h('span', { class: 'selo-madcat', title: `Firmware MadCatPAWS v${t.paws.versao}. As funções MadCat estão habilitadas.` }, icon('PawPrint', 16), h('span', {}, 'MadCat'));
export const lerFns = async (t, perfil) => [await t.mapaFn(perfil, 0), await t.mapaFn(perfil, 1)];
// a função que o toque da tecla dispara: no MT, o toque fica no mapa 1 e o segurar no principal
const toque = (d, k) => (tipoV3(d, k) === 'MT' ? d.sub[1][k] : d.base[k]), livre = (d, k) => [undefined, 'SOCD'].includes(tipoV3(d, k));
export const modoNaTecla = (d, k) => (livre(d, k) || tipoV3(d, k) === 'MT' ? fnDe(toque(d, k)) : null);
// a tecla que liga a camada no toggle também desliga: nessa camada, a posição dela é a volta
export const ehVoltaV3 = (d, k, n) => { const f = modoNaTecla(d, k); return f?.n === n && f.modo === 2; };

const MODOS = [
  ['Momentary', (n) => `A camada Fn${n} vale enquanto você segura a tecla.`],
  ['One-shot', (n) => `Toque a Fn${n}: só a próxima tecla sai da camada Fn${n}. Ctrl, Shift, Alt e Win não contam. Desiste em 3 segundos ou com outro toque; segurar funciona como Momentary.`],
  ['Toggle on/off', (n) => `Toque a Fn${n} para ligar a camada e de novo para voltar.`],
];
export function quadroModoFnV3({ t, d, n, mudar, redesenhar, nome, principal }) {
  const l = Array.from({ length: LUGARES }, (_, k) => k), nomes = (x) => x.map(nome).join(' e ');
  const teclas = l.filter((k) => modoNaTecla(d, k)?.n === n), segura = l.filter((k) => tipoV3(d, k) === 'MT' && fnDe(d.base[k])?.n === n);
  const modos = new Set(teclas.map((k) => modoNaTecla(d, k).modo)), atual = modos.size === 1 ? [...modos][0] : !teclas.length && segura.length ? 0 : -1;
  const box = h('fieldset', { class: 'modo-fn', disabled: !teclas.length }, h('legend', {}, `Modo da Fn${n}`));
  MODOS.forEach(([rotulo, texto], m) => {
    const el = h('label', { class: 'com-dica' }, h('input', { type: 'radio', name: 'modo-fn-v3', value: m, checked: m === atual, onChange: () => mudar(`modo da Fn${n}: ${rotulo}`, async () => {
      for (const k of teclas) { const mt = tipoV3(d, k) === 'MT', v = await t.gravarTecla(d.perfil, k, codigoFn(n, m), { sub: mt ? 1 : 0 }); if (mt) d.sub[1][k] = v; else d.base[k] = v; }
      redesenhar();
    }) }), h('span', {}, rotulo));
    el.dica = () => ({ titulo: rotulo, linhas: [['', texto(n)]] }); box.append(el);
  });
  const recado = teclas.length ? (segura.length ? `No segurar de ${nomes(segura)}, a Fn${n} não muda.` : '') : segura.length ? `A Fn${n} está no segurar de ${nomes(segura)}. Mude em Teclas avançadas.` : `${d.base.some((v) => ehFn(v) && !fnDe(v)) ? 'A tecla Fn de fábrica funciona segurando, mas não tem estes modos.' : `Nenhuma tecla abre a Fn${n}.`} Para usar os modos, selecione uma tecla na Camada principal e ponha a Fn${n} nela, em Funções > Especial.`;
  return h('div', { class: 'modo-fn-caixa' }, box, recado && h('p', { class: 'muted small', role: 'status' }, recado),
    !teclas.length && !segura.length && principal ? h('button', { class: 'ghost small-btn', 'data-ir-principal': '', onClick: principal }, 'Ir para a Camada principal') : null); // dentro da camada, a tecla não abriria nada (dúvida do Victor, 27/12/2026)
}

export function chavePropria({ t, d, mudar, redesenhar }) {
  const on = t.temPropria(d.perfil);
  const el = toggle({ label: 'Fn própria deste perfil', value: on, onChange: (v) => {
    if (!v && !confirm('Desligar apaga as camadas Fn próprias deste perfil, no Windows e no Mac, e ele volta a usar a Fn comum. Exporte o perfil antes se quiser poder voltar. Continuar?')) return redesenhar();
    return mudar(`Fn própria do perfil ${d.perfil + 1}: ${v ? 'liga' : 'desliga'}`, async () => { await t.usarPropria(d.perfil, v); d.fns = await lerFns(t, d.perfil); d.fn = d.fns[t.fnTela]; redesenhar(); });
  } });
  return h('div', { class: 'fn-propria' }, el, h('p', { class: 'muted small' }, on ? 'As mudanças na Fn1 e na Fn2 ficam só neste perfil.' : 'A Fn1 e a Fn2 são comuns: mudar aqui muda em todos os perfis sem Fn própria.'));
}

// o sistema em uso é uma chave no teclado; aqui se escolhe de qual deles são as camadas Fn na tela
export function botoesSistemaV3({ t, d, mudar, redesenhar }) {
  const uso = d.opcoes?.sistema;
  return h('div', { class: 'row tight fn-sistema', role: 'group', 'aria-label': 'Sistema' }, ['WIN', 'MAC'].map((n, i) => h('button', { class: 'ghost small-btn' + (i === t.sisTela ? ' on' : ''), 'data-sistema': n, title: `Mostra e edita as camadas Fn do ${i ? 'Mac' : 'Windows'}. Quem troca o sistema em uso é a chave no próprio teclado.`, onClick: () => i !== t.sisTela
    && mudar(`camadas Fn ${n}`, async () => { t.qualSistema = i; d.fns = await lerFns(t, d.perfil); d.fn = d.fns[t.fnTela]; redesenhar(); }) }, n)),
    uso <= 1 ? h('span', { class: 'muted small' }, `Em uso: ${uso ? 'Mac' : 'Windows'}`) : null);
}

// principal, Fn1 e Fn2 do sistema na tela. Tecla com MT, DKS ou TGL fica como está: nela, o mapa principal é parte da função avançada
export function botaoRestaurarV3({ t, d, mudar, redesenhar }) {
  return h('button', { class: 'ghost small-btn', 'data-restaurar': '', onClick: () => confirm(`Restaurar as teclas de fábrica na camada principal, na Fn1 e na Fn2 (${t.sisTela ? 'Mac' : 'Windows'}) deste perfil?\n\n${t.temPropria(d.perfil) ? '' : 'A Fn é comum: ela volta ao padrão em todos os perfis sem Fn própria. '}A luz, o curso, os macros e as teclas avançadas não mudam. Exporte seu perfil antes se quiser poder voltar.`)
    && mudar('teclas de fábrica', async () => {
      const [FABRICA, FABRICA_FN] = FABRICAS[t.info.id], difere = (a, b) => a.some((x, i) => x !== b[i]);
      for (let k = 0; k < LUGARES; k++) if (livre(d, k) && difere(d.base[k], FABRICA[k])) d.base[k] = await t.gravarTecla(d.perfil, k, [...FABRICA[k]]);
      for (const fn of [0, 1]) { const f = FABRICA_FN[t.sisTela * 2 + fn]; for (let k = 0; k < LUGARES; k++) if (difere(d.fns[fn][k], f[k])) d.fns[fn][k] = await t.gravarTeclaFn(d.perfil, k, [...f[k]], { fn }); }
      redesenhar();
    }) }, icon('RotateCcw', 14), 'Restaurar');
}
