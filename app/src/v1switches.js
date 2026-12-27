// Família antiga (v1): o switch de cada tecla. O teclado diz quais aceita (ordem 118, números do hub da Sparklink) e guarda, por tecla, a posição nessa lista (campo 25).
// Uma posição fora da lista faria o firmware ler a curva no lugar errado: só vai o que ele mesmo informou. A escolha vale para todos os perfis.
// Com o nosso firmware (WIN 60 HE MAX, a partir da v6), a última posição, que de fábrica repete a curva da segunda, pode virar qualquer switch da lista da família v2:
// ele monta a curva com o curso e o coeficiente, pela mesma conta da v2.
import { modeloV1 } from './v1modelos.js';
import { h, log } from './ui.js';
import { listaV2 } from './switches.js';
import { NAMES } from './switchnames.js';
import { switchArt } from './switchart.js';
import { CAMPO } from './v1.js';
import { TEM, tem } from './v1paws.js';

export const LIVRE = 18; // comando 60: curso e coeficiente, no teclado todo
// número -> nome no hub.sparklinkplayjoy.com (26/12/2026)
const ZH = ['', '磁玉Pro', '万磁王RGB', '万磁王', '磁玉Gaming', '天王轴', '天王轴电竞', 'POM万磁王', '双轨磁白轴', '海木磁轴', '磁墨轴', '咏春轴', 'IPI雷电轴', '利维坦轴', '黑皇轴', '形意轴', '磁轴16', '心悦粉磁轴', '磁玉轴', '', '', '合金轴', '', '紫星轴', '天际线轴', '冰磁轴', '泰山轴', '黑皇轴', '海皇轴', '玉皇轴',
  '爱心万磁王', '天空轴', '磁玉Max', '万磁Pro', '红莲轴', '八宝轴', '禾金轴', '佳达隆轴', '磁白轴', '幻晶轴', '蓝冰轴', '粉皇轴', '磁力MAX', '磁神轴', '二代磁白轴', '曜夜轴', '曜影轴', '万磁Gaming围墙轴', '佳达隆低配轴', '蝠星轴', '瑞翼鲨', 'owlab ti', '赤霄磁轴', '桃晶轴', '悟空轴', 'RGB万磁王', '绿龙轴', '冰磁轴', '磁玉Pro', '佳达隆 磁珀',
  '佳达隆 万磁 Gaming', '凯华磁神', '星磁轴', '天青轴', '闪雷轴', '蝶翼磁轴', '佳达隆万磁轴 Gaming', '青蛇轴', '科泰轴', 'TTC万磁王', 'ti轴', '磁玉POM', '如意轴', '浅粉轴', '冰玉轴', '太阳神轴', '雨露Gaming', '雷电轴', '磁玉Max', '八宝轴'];
const NOMES = { 1: 'Gateron Magnetic Jade Pro', 3: 'TTC King of Magnetic', 11: 'Aula Wing Chun', 14: 'Black Emperor*', 15: 'Xingyi*' };
let grupos = null, busca = '';
const lista = () => (grupos ??= listaV2());
const chave = (s) => s.toLowerCase().replace(/[轴\s]/g, '');
const porZh = (zh) => { for (const b of lista()) for (const x of b.items) if (chave(x.zh ?? '') === chave(zh)) return x.name; return null; };
const nomeDe = (n) => ({ zh: ZH[n] || null, name: NOMES[n] ?? (ZH[n] && porZh(ZH[n])) ?? ZH[n] ?? `Switch ${n}` });

export async function lerSwitches(t, teclas) {
  let ids; try { ids = await t.switchesAceitos(); } catch { return null; } // teclado que não informa: a aba não aparece
  if (!ids.length) return null;
  const de = Object.fromEntries(await t.campo(teclas, 25));
  const b = t.paws?.funcoes & TEM.curva ? await t.ajuste(LIVRE) : null, curso = b && (b[0] | (b[1] << 8)), coef = b && (b[2] | (b[3] << 8));
  return { ids, de, livre: curso && coef ? { axisRangeMax: curso, axisCoefficient: coef } : null };
}

// arquivo exportado: só entra em teclado com a mesma lista de switches
export const switchesNoArquivo = (d) => (d.switches ? { switches: { ids: d.switches.ids, de: d.switches.de, livre: d.switches.livre } } : {});
export const cabeNoTeclado = (j, d) => !!j.switches && !!d.switches && j.switches.ids.join() === d.switches.ids.join();
export async function aplicarSwitches(t, d, j) {
  if (!cabeNoTeclado(j, d)) return;
  const S = d.switches, n = S.ids.length, { de, livre } = j.switches, [a, b] = livre ? [livre.axisRangeMax, livre.axisCoefficient] : [0, 0];
  if (t.paws?.funcoes & TEM.curva && (a !== (S.livre?.axisRangeMax ?? 0) || b !== (S.livre?.axisCoefficient ?? 0))) await t.mudarAjuste(LIVRE, [a & 255, a >> 8, b & 255, b >> 8]);
  for (const [k, v] of Object.entries(de)) if (S.de[k] !== v) await t.gravarSwitch(+k, v, n);
}

export function painelSwitches({ t, d, sel, mudar, redesenhar }) {
  const S = d.switches, ultimo = S.ids.length - 1, podeLivre = tem(t, TEM.curva), lembra = `v1-switch-${t.info.placa}`;
  const mesmo = (x, y) => x && y && x.axisRangeMax === y.axisRangeMax && x.axisCoefficient === y.axisCoefficient;
  // muitos switches têm os mesmos números: vale o nome que a pessoa escolheu neste navegador, se os números ainda baterem
  const nomeLivre = () => {
    if (!S.livre) return null;
    try { const g = JSON.parse(localStorage.getItem(lembra)); if (mesmo(g, S.livre)) return g; } catch {}
    return lista().flatMap((b) => b.items).find((x) => mesmo(x, S.livre)) ?? { ...S.livre, name: 'Switch da lista' };
  };
  const livre = nomeLivre(), atual = sel.length ? S.de[sel.at(-1)] : null;
  const gravar = (i, teclas) => mudar(`switch ${i} em ${teclas.join(' ')}`, async () => { for (const k of teclas) S.de[k] = await t.gravarSwitch(k, i, S.ids.length); log('Switch trocado. Calibre essas teclas na aba Calibração.'); redesenhar(); });
  const mudaLivre = (x) => {
    const outras = Object.keys(S.de).map(Number).filter((k) => S.de[k] === ultimo && !sel.includes(k)), teclas = [...sel];
    if (outras.length && !mesmo(x, S.livre) && !confirm(`O teclado guarda um switch da lista por vez. ${outras.length} tecla(s) que já usam essa posição também passam para ${x?.name ?? nomeDe(S.ids[ultimo]).name}. Continuar?`)) return;
    return mudar(`switch da lista: ${x ? `${x.axisRangeMax} um, coeficiente ${x.axisCoefficient}` : 'de fábrica'}`, async () => {
      const [a, b] = x ? [x.axisRangeMax, x.axisCoefficient] : [0, 0];
      if (!mesmo(x, S.livre)) { await t.mudarAjuste(LIVRE, [a & 255, a >> 8, b & 255, b >> 8]); S.livre = x ? { axisRangeMax: a, axisCoefficient: b } : null; }
      try { x ? localStorage.setItem(lembra, JSON.stringify(x)) : localStorage.removeItem(lembra); } catch {}
      for (const k of teclas) S.de[k] = await t.gravarSwitch(k, ultimo, S.ids.length);
      // acionamento abaixo do fim do curso novo nunca seria alcançado
      if (x) for (const k of [...teclas, ...outras]) if (d.curso[k] > a) d.curso[k] = await t.gravar(k, CAMPO.curso, a);
      if (x && d.cursoGeral?.curso * 1000 > a) log('O curso geral está abaixo do fim deste switch. Diminua o curso geral.');
      log('Switch trocado. Calibre essas teclas na aba Calibração.'); redesenhar();
    });
  };
  const cartao = (x, on, f, extra) => h('button', { class: 'card axis' + (on ? ' on' : ''), disabled: !sel.length, 'data-switch': x.dado, onClick: f }, switchArt(x.color),
    h('span', { class: 'sw-text' }, h('b', {}, x.name), h('span', { class: 'muted' }, [x.zh, x.axisRangeMax && `${(x.axisRangeMax / 1000).toFixed(2)} mm`, extra].filter(Boolean).join(' · '))));
  const conta = (i) => Object.values(S.de).filter((v) => v === i).length, uso = (n) => (n ? `${n} tecla(s)` : '');
  const fabrica = S.ids.map((n, i) => cartao({ ...nomeDe(n), dado: `v1-${i}` }, atual === i && !(i === ultimo && livre), () => (i === ultimo && S.livre ? mudaLivre(null) : gravar(i, [...sel])), i === ultimo && livre ? '' : uso(conta(i))));
  const corpo = h('div', {}), desenha = () => {
    const q = busca.trim().toLowerCase().split(/\s+/), g = lista().map((b) => ({ ...b, items: b.items.filter((x) => q.every((w) => `${b.brand} ${x.name} ${x.zh || ''}`.toLowerCase().includes(w))) })).filter((b) => b.items.length);
    corpo.replaceChildren(...g.flatMap((b) => [h('h3', { class: 'sw-brand' }, b.brand), h('div', { class: 'sw-grid' }, b.items.map((x) => cartao({ ...x, dado: x.axisV2Id }, atual === ultimo && mesmo(x, S.livre) && x.name === livre?.name, () => mudaLivre(x))))]), g.length ? '' : h('p', { class: 'muted' }, 'Nenhum switch com esse nome.'));
  };
  const campo = h('input', { type: 'text', placeholder: 'Buscar switch', value: busca }); campo.addEventListener('input', () => { busca = campo.value; desenha(); });
  desenha();
  return h('div', { class: 'v1-switches' },
    sel.length ? null : h('p', { class: 'muted center' }, 'Selecione teclas no teclado acima (clique ou arraste).'),
    h('h3', {}, 'Do teclado'), h('div', { class: 'sw-grid' }, fabrica),
    h('p', { class: 'muted small' }, 'Escolha só o switch que está no teclado e calibre as teclas depois. Vale para todos os perfis.'),
    modeloV1(t) ? h('p', { class: 'muted small' }, 'De fábrica, Gateron Magnetic Jade Pro e TTC King of Magnetic usam a mesma curva neste teclado.') : null,
    podeLivre && livre ? [h('h3', {}, 'Da lista, em uso'), h('div', { class: 'sw-grid' }, cartao({ ...livre, dado: 'livre' }, atual === ultimo, () => gravar(ultimo, [...sel]), uso(conta(ultimo))))] : null,
    podeLivre ? [h('div', { class: 'picker-head sw-head' }, h('h3', {}, 'Todos os switches'), campo), h('p', { class: 'muted small' }, 'O firmware MadCatPAWS monta a curva do switch escolhido. O teclado guarda um da lista por vez, além dos dele. * Nome traduzido do chinês.'), corpo] : null);
}
