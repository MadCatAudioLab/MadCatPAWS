// FUN60 Ultra e FUN60 Pro com o firmware MadCatPAWS (D7 em v3.js): camadas Fn1, Fn2 e Fn3, só de cada perfil, modo da Fn, Windows/Mac e Restaurar teclas. Só aparece com o nosso firmware.
import { h } from './ui.js';
import { icon } from './icons.js';
import { COL, LUGARES } from './v3.js';
import { fnDe, codigoFn } from './v3funcoes.js';
import { tipoV3, tirarV3 } from './v3avancadas.js';
import { mtsDaPredefinicao } from './v3presets.js';
import { FABRICAS } from './v3fun60.js';

export const seloV3 = (t) => t.paws && h('span', { class: 'selo-madcat', title: `Firmware MadCatPAWS v${t.paws.versao}. As funções MadCat estão habilitadas.` }, icon('PawPrint', 16), h('span', {}, 'MadCat'));
export const lerFns = async (t, perfil) => [await t.mapaFn(perfil, 0), await t.mapaFn(perfil, 1), await t.mapaFn(perfil, 2)];
// a função que o toque da tecla dispara: no MT, o toque fica no mapa 1 e o segurar no principal
const toque = (d, k) => (tipoV3(d, k) === 'MT' ? d.sub[1][k] : d.base[k]), livre = (d, k) => [undefined, 'SOCD'].includes(tipoV3(d, k));
export const modoNaTecla = (d, k) => (livre(d, k) || tipoV3(d, k) === 'MT' ? fnDe(toque(d, k)) : null);
// a tecla que liga a camada no toggle também desliga: nessa camada, a posição dela é a volta
export const ehVoltaV3 = (d, k, n) => { const f = modoNaTecla(d, k); return f?.n === n && f.modo === 2; };

const MODOS = [
  ['Momentary', (n) => `Segure a Fn${n}: as outras teclas fazem o que está nesta camada.`],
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
  const recado = teclas.length ? [atual >= 0 ? MODOS[atual][1](n) : '', segura.length ? `No segurar de ${nomes(segura)}, a Fn${n} não muda.` : ''] : segura.length ? [`A Fn${n} está no segurar de ${nomes(segura)}. Mude em Teclas avançadas.`] : [`Nenhuma tecla abre a Fn${n}. Selecione uma tecla na Camada principal e ponha a Fn${n} nela, em Especial.`];
  return h('div', { class: 'modo-fn-caixa' }, box, recado.filter(Boolean).map((x) => h('p', { class: 'muted small', role: 'status' }, x)),
    !teclas.length && !segura.length && principal ? h('button', { class: 'ghost small-btn', 'data-ir-principal': '', onClick: principal }, 'Ir para a Camada principal') : null); // dentro da camada, a tecla não abriria nada (dúvida do Victor, 27/12/2026)
}

// Windows ou Mac: acende o que está em uso, e as camadas Fn na tela são as desse sistema. No Pro, os botões trocam o sistema do teclado (o mesmo que segurar Fn + O); no Ultra é uma chave física, e aqui só acende (Victor, 27/12/2026)
// Sem o conjunto Mac no firmware (v6): WIN e MAC trocam as teclas Win e Alt do perfil aberto, como no Mac de fábrica. L-Win 17, L-Alt 23 e R-Alt 65 no Pro
const TROCA = [[17, 0xe3, 0xe2], [23, 0xe2, 0xe3], [65, 0xe6, 0xe7]], tecla = (u) => [0, 0, u, 0], eh = (v, u) => !!v && !v[0] && !v[1] && v[2] === u && !v[3];
const sistemaDasTeclas = (d) => (TROCA.every(([k, w]) => eh(d.base[k], w)) ? 0 : TROCA.every(([k, , m]) => eh(d.base[k], m)) ? 1 : -1);
function teclasDoSistema({ t, d, mudar, redesenhar }) {
  const agora = sistemaDasTeclas(d);
  return h('div', { class: 'row tight fn-sistema', role: 'group', 'aria-label': 'Sistema' }, ['WIN', 'MAC'].map((n, i) => h('button', { class: 'ghost small-btn' + (i === agora ? ' on' : ''), 'data-sistema': n, 'aria-pressed': String(i === agora), title: i ? 'Mac: troca a tecla Win com a Alt da esquerda e põe Command na Alt da direita, neste perfil.' : 'Windows: Win e Alt nos lugares de fábrica, neste perfil.',
    onClick: () => i !== agora && (agora >= 0 || confirm('As teclas Win e Alt deste perfil foram personalizadas. Substituir mesmo assim?')) && mudar(`teclas do ${i ? 'Mac' : 'Windows'}`, async () => { for (const x of TROCA) { const v = tecla(x[1 + i]); if (!eh(d.base[x[0]], v[2])) d.base[x[0]] = await t.gravarTecla(d.perfil, x[0], v); } redesenhar(); }) }, n)));
}
export const luzesSistemaV3 = (t, trocar, o) => t.semMac ? teclasDoSistema(o) : h('div', { class: 'row tight fn-sistema', role: t.trocaSistema ? 'group' : 'status', 'aria-label': 'Sistema', title: t.trocaSistema ? null : 'Quem troca é a chave Windows/Mac do teclado. As camadas Fn na tela são as do sistema aceso.' }, ['WIN', 'MAC'].map((n, i) => { const on = i === t.sisTela;
  return t.trocaSistema ? h('button', { class: 'ghost small-btn' + (on ? ' on' : ''), 'data-sistema': n, 'aria-pressed': String(on), title: `Passa o teclado para ${i ? 'Mac' : 'Windows'}. No teclado, de fábrica: segure Fn + O por uns 3 segundos.`, onClick: () => !on && trocar(i) }, n) : h('span', { class: on ? 'on' : '', 'data-sistema': n, 'aria-current': String(on) }, n); }));

// camada principal do perfil, e a Fn1, a Fn2 e a Fn3 dele, no Windows e no Mac. Tecla com MT, DKS ou TGL fica como está: nela, o mapa principal é parte da função avançada
export function botaoRestaurarV3({ t, d, mudar, redesenhar }) {
  return h('button', { class: 'ghost small-btn', 'data-restaurar': '', onClick: () => confirm('Restaurar as teclas de fábrica nas 4 camadas deste perfil?\n\nA Fn1 volta com as funções de fábrica, e a Fn2 e a Fn3 ficam vazias, no Windows e no Mac. Os outros perfis, a luz, o curso, os macros e as teclas avançadas não mudam. Exporte seu perfil antes se quiser poder voltar.')
    && mudar('teclas de fábrica', async () => {
      const [FABRICA] = FABRICAS[t.info.id];
      for (const k of mtsDaPredefinicao(t, d)) await tirarV3(t, d, k); // o tap/hold do Caps e do Enter faz parte das predefinições; os que a pessoa criou ficam
      for (let k = 0; k < LUGARES; k++) if (livre(d, k) && d.base[k].some((x, i) => x !== FABRICA[k][i])) d.base[k] = await t.gravarTecla(d.perfil, k, [...FABRICA[k]]);
      await t.restaurarFn(d.perfil); d.fns = await lerFns(t, d.perfil); d.fn = d.fns[t.fnTela];
      redesenhar();
    }) }, icon('RotateCcw', 14), 'Restaurar');
}
