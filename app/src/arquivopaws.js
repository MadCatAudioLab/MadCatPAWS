// O que só existe no firmware modificado, dentro do JSON do perfil: bloco "paws" { versao, cores, luz, sticky, mouse, inativas }.
// Regra do Victor (23/12/2026): o JSON exportado leva tudo. O hub não conhece o bloco. Tela nova que grave no teclado: incluir aqui.
import { store } from './store.js';
import { log } from './ui.js';
import { versaoPaws, temFuncao, lerCores, gravarCor, lerAviso, gravarAviso, comBrilho, lerSticky, gravarSticky, lerMouse, gravarMouse, lerAtalho, gravarAtalho, ATALHO, PADRAO, INDICA, LUZ, STICKYKEYS, MOUSEKEYS } from './pawsluz.js';
import { estadoPadrao, lerPadrao, salvarPadrao, lerIndicacao, salvarIndicacao, ligarPadrao, padraoValido, paraTexto, deTexto } from './padraoluz.js';
import { inativas, guardarInativas } from './conflitos.js';

const posicao = () => store.configs.findIndex((c) => c.key === store.currentConfig); // a luz do perfil é gravada pela posição dele, 0 a 3

// null = firmware oficial. O que o firmware não tem ou não respondeu fica de fora do bloco e em "faltou"
export async function lerPaws() {
  const versao = await versaoPaws();
  if (!versao) return null;
  const bloco = { versao }, faltou = [], p = posicao();
  const pega = async (nome, tem, fn) => { if (!tem) return; const v = await fn().catch(() => null); if (v) bloco[nome] = v; else faltou.push(nome); };
  await pega('cores', temFuncao(LUZ), lerCores);
  await pega('luz', temFuncao(LUZ) && versao >= 7 && p >= 0 && p < 4, async () => {
    const a = await lerAviso(p);
    if (!a?.cores) return null;
    const { versao: _, bri, ...luz } = a; // o brilho vai dentro das cores: app antigo também importa
    return { ...luz, cores: a.cores.map((c) => ({ cor: comBrilho(c.cor, bri), teclas: [...c.teclas] })) }; // teclas: linha * 15 + coluna
  });
  await pega('sticky', temFuncao(STICKYKEYS) && versao >= 9, lerSticky);
  await pega('mouse', temFuncao(MOUSEKEYS) && versao >= 8, async () => { const m = await lerMouse(); return m && { dpi: m.dpi, roda: m.roda }; });
  await pega('atalho', temFuncao(ATALHO), lerAtalho); // global, como o mouse
  if (temFuncao(PADRAO)) try { const e = await estadoPadrao(), b = e.tem && await lerPadrao(); if (b) bloco.padrao = { ligado: e.ligado, segue: e.segue, dados: paraTexto(b) }; const i = e.temB && await lerIndicacao(); if (i) bloco.indicacao = { dados: paraTexto(i) }; } catch { faltou.push('padrao'); } // sem padrão salvo não é falha
  if (inativas().length) bloco.inativas = inativas(); // funções paradas por causa do sticky: voltam quando ele for desligado
  return { bloco, faltou };
}

const inteiro = (v, a, b) => { if (!Number.isInteger(v) || v < a || v > b) throw new Error('valor fora do limite no arquivo'); return v; };
const ehCor = (c) => { if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error('cor inválida no arquivo'); return c; };

// devolve os nomes do que não foi gravado; um item que falha não impede os outros
export async function gravarPaws(b) {
  if (!b || typeof b !== 'object') return []; // arquivo do hub ou antigo: o que está no teclado continua
  const versao = await versaoPaws(), falhou = [], p = posicao();
  const poe = async (nome, chave, tem, fn) => {
    if (!b[chave]) return;
    if (!tem) { falhou.push(nome); log(`${nome}: este teclado não tem a função; não foi importado.`); return; }
    try { await fn(b[chave]); } catch (e) { falhou.push(nome); log(`✗ ${nome}: ${e?.message || e}`); }
  };
  await poe('Cores do Caps Lock e da Fn', 'cores', versao && temFuncao(LUZ), async (cores) => {
    const atual = await lerCores();
    for (const [i, c] of cores.slice(0, 8).entries()) {
      for (const k of 'RGBA') inteiro(c[k], 0, 255);
      if (![...'RGBA'].every((k) => atual?.[i]?.[k] === c[k])) await gravarCor(i, c);
    }
  });
  await poe('Indicação de perfil', 'luz', versao >= 7 && temFuncao(LUZ) && p >= 0 && p < 4, async (a) => {
    for (const [k, max] of [['n', 126], ['on', 255], ['off', 255], ['suave', 255], ['fade', 30], ['efeito', 20], ['dur', 255], ['vel', 255]]) inteiro(a[k], 0, max);
    if (a.espera !== undefined) inteiro(a.espera, 1, 255);
    if (a.velCap !== undefined) inteiro(a.velCap, 2, 100);
    if (a.cap && !temFuncao(INDICA)) throw new Error('a indicação capturada precisa do firmware v15');
    const cores = a.cores.slice(0, 4).map((c) => ({ cor: ehCor(c.cor), teclas: new Set(c.teclas.map((x) => inteiro(x, 0, 89))) }));
    if (!cores.length) throw new Error('sem cores no arquivo');
    await lerAviso(p); // gravarAviso só manda o que mudou em relação à última leitura, que pode ser de outro perfil
    await gravarAviso(p, { ...a, cores });
  });
  await poe('Teclas de mouse', 'mouse', versao >= 8 && temFuncao(MOUSEKEYS), (m) => gravarMouse({ dpi: inteiro(m.dpi, 10, 10000), roda: inteiro(m.roda, 1, 100) }));
  await poe('Atalho da luz', 'atalho', temFuncao(ATALHO), (v) => gravarAtalho(inteiro(v, 1, 7)));
  await poe('Sticky keys', 'sticky', versao >= 9 && temFuncao(STICKYKEYS), (s) => gravarSticky({ ms: inteiro(s.ms, 100, 5000), mods: inteiro(s.mods, 0, 255) }));
  await poe('Padrão capturado', 'padrao', temFuncao(PADRAO), async (x) => { const d = deTexto(x.dados); if (!padraoValido(d)) throw new Error('padrão inválido no arquivo'); await salvarPadrao(d); if (x.ligado) await ligarPadrao(true, !!x.segue); });
  await poe('Indicação capturada', 'indicacao', temFuncao(INDICA), async (x) => { const d = deTexto(x.dados); if (!padraoValido(d)) throw new Error('padrão inválido no arquivo'); await salvarIndicacao(d); });
  if (Array.isArray(b.inativas) && b.sticky && !falhou.includes('Sticky keys')) {
    guardarInativas(b.inativas.filter((x) => [x?.row, x?.col].every(Number.isInteger) && x.mode >= 1 && x.mode <= 7 && x.data));
  }
  return falhou;
}
