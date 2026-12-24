// Família antiga (v1): teclas avançadas e macros. Só monta a tela; os comandos estão em v1.js.
import { h, log, stepper, toggle } from './ui.js';
import { keyName } from './keyboard.js';
import { pickKey } from './keypicker.js';
import { codeToHid } from './hidcodes.js';
import { AV, MACRO_ACOES } from './v1.js';
import { ligadaV1, escolherV1, rotuloDe, painelStickyV1 } from './v1paws.js';
import { nome } from './telav1.js';

const TIPOS = [
  ['SOCD', 'Duas teclas opostas (ex.: A e D): define qual delas vale quando as duas estão pressionadas.'],
  ['DKS', 'Até 4 teclas, cada uma ligada em pontos diferentes da descida e da subida.'],
  ['MPT', 'Até 3 teclas, uma para cada profundidade.'],
  ['MT', 'Um toque envia uma função e segurar envia outra.'],
  ['TGL', 'Um toque mantém a tecla pressionada; outro toque solta.'],
  ['END', 'Envia outra tecla ao soltar.'],
  ['RS', 'Entre duas teclas, vale a que estiver mais funda.'],
];
const STICKY = ['Sticky', 'Um toque no modificador vale para a próxima tecla. Cada perfil guarda as próprias teclas e o próprio tempo.'];
const DUPLAS = ['SOCD', 'RS'];
const MODOS_SOCD = ['A última pressionada vence', 'A primeira tecla tem prioridade', 'A segunda tecla tem prioridade', 'Nenhuma das duas é enviada'];
const tipoDe = (d, tecla) => Object.keys(AV).find((n) => AV[n] === ((d.modo[tecla] ?? 0) & 15));
const real = (d, tecla) => { const c = d.camadas[0][tecla]; return c > 1 && c < 256 ? c : tecla; }; // a função que a tecla tem hoje
const copia = (o) => JSON.parse(JSON.stringify(o));
let tipo = 'SOCD', form = null, dono = ''; // o formulário sobrevive quando a aba é redesenhada

// a lista de tipos fica na lateral da tela (telav1.js)
export const tiposDe = (t) => [...TIPOS, ...(ligadaV1(t) && t.paws ? [STICKY] : [])].map(([n]) => n);
export const tipoAtual = (t) => (tiposDe(t).includes(tipo) ? tipo : 'SOCD');
export const mudarTipo = (n) => { tipo = n; form = null; };

async function relerModos(t, d, teclas) { for (const [k, v] of await t.campo(teclas, 8)) d.modo[k] = v; }

export function painelAvancadas({ t, d, sel, mudar, limpar, escolher, redesenhar }) {
  const chave = `${tipo}:${sel.join(',')}`, teclas = DUPLAS.includes(tipo) ? sel.slice(0, 2) : sel.slice(-1);
  if (dono !== chave) { dono = chave; form = null; }
  const box = h('div', { class: 'content-av' }), madcat = ligadaV1(t), tipos = madcat && t.paws ? [...TIPOS, STICKY] : TIPOS;
  if (!tipos.some(([n]) => n === tipo)) { tipo = 'SOCD'; return painelAvancadas({ t, d, sel, mudar, limpar, escolher, redesenhar }); }
  const nova = () => {
    const [a, b] = teclas, k = (x) => (x ? real(d, x) : 0);
    return { SOCD: { par: [a, b], teclas: [k(a), k(b)], modo: 0, atraso: 0 }, RS: { par: [a, b] }, DKS: { teclas: [k(a), 0, 0, 0], fases: [0x1f, 0, 0, 0], pontos: [1.5, 3] },
      MPT: { teclas: [k(a), 0, 0], pontos: [0.5, 1.5, 2.5] }, MT: { teclas: [0, k(a)], tempo: 200 }, TGL: { teclas: [k(a)], tempo: 200 }, END: { teclas: [0], atraso: 0 } }[tipo];
  };
  const usadas = d.posicoes.map((p) => p.tecla).filter((k) => tipoDe(d, k) === tipo);
  box.append(h('p', { class: 'muted center' }, tipos.find(([n]) => n === tipo)[1]));
  if (tipo === 'Sticky') { box.append(painelStickyV1({ t, d, mudar, redesenhar })); return box; }
  if (DUPLAS.includes(tipo) ? teclas.length < 2 : !teclas.length) box.append(h('div', { class: 'add-adv' }, DUPLAS.includes(tipo) ? 'Clique em duas teclas no teclado acima para criar o par' : 'Clique em uma tecla no teclado acima para configurar'));
  else if (!form && teclas.some((k) => tipoDe(d, k) === tipo)) { // já existe: mostra o que está no teclado
    const de = dono;
    box.append(h('p', { class: 'muted center' }, 'Lendo teclas avançadas…'));
    t.lerAvancada(teclas.find((k) => tipoDe(d, k) === tipo), tipo).then((f) => { if (dono !== de) return; form = f.par && f.par.some((k) => !teclas.includes(k)) ? nova() : f; redesenhar(); }, (e) => { log(`✗ v1 ${tipo}: ${e?.message || e}`); if (dono === de) { form = nova(); redesenhar(); } });
  } else { form ??= nova(); box.append(editor()); }
  if (usadas.length) box.append(h('div', { class: 'adv-list' }, usadas.map((k) => h('div', { class: 'adv-item' }, h('b', {}, nome(d.camadas[0][k])),
    h('button', { class: 'ghost small-btn', onClick: async () => { let l = [k]; if (DUPLAS.includes(tipo)) l = (await t.lerAvancada(k, tipo).catch(() => null))?.par ?? l; escolher(l); } }, 'Editar'),
    h('button', { class: 'ghost small-btn', onClick: () => excluir(k, tipo) }, 'Excluir')))));
  return box;

  function editor() {
    const vaga = (rotulo, i) => h('div', { class: 'slot' }, h('span', { class: 'muted small' }, rotulo), h('button', { class: 'ghost', onClick: async () => {
      // o MT desta família aceita Combine e mídia no toque e no segurar (visto na varredura do firmware 1.1.1); Fn, perfis e mouse só com o firmware modificado
      const c = tipo === 'MT' && madcat ? await escolherV1(rotulo, !!t.paws) : await pickKey({ title: rotulo, cats: [['basic', 'Básico']] }); if (c != null) { if (i < 0) form.duplo = c; else form.teclas[i] = c; redesenhar(); } } },
      (i < 0 ? form.duplo : form.teclas[i]) ? rotuloDe(i < 0 ? form.duplo : form.teclas[i]) : 'Nenhuma'));
    const ms = (rotulo, c, min, max) => stepper({ label: rotulo, min, max, step: 10, value: form[c], unit: 'ms', onChange: (v) => { form[c] = v; } });
    const mm = (rotulo, i) => stepper({ label: rotulo, min: d.precisao?.min ?? 0.1, max: d.precisao?.max ?? 3.4, step: 0.01, value: form.pontos[i], unit: 'mm', onChange: (v) => { form.pontos[i] = v; } });
    const f = h('div', { class: 'adv-form' }), outra = teclas.map((k) => tipoDe(d, k)).find((x) => x && x !== tipo), comAtraso = t.versao >= 10007;
    if (outra) f.append(h('p', { class: 'warn' }, `Esta tecla já usa ${outra}. Salvar substitui a função atual.`));
    if (tipo === 'SOCD') f.append(h('div', { class: 'slots' }, vaga('Primeira tecla', 0), vaga('Segunda tecla', 1)),
      h('div', { class: 'grid-btns' }, MODOS_SOCD.map((n, i) => h('div', { class: 'mode-opt' + (form.modo === i ? ' on' : ''), onClick: () => { form.modo = i; redesenhar(); } }, n))), ...(comAtraso ? [ms('Atraso', 'atraso', 0, 1000)] : []));
    if (tipo === 'RS') f.append(h('p', { class: 'center' }, form.par.map((k) => nome(d.camadas[0][k])).join(' ↔ ')));
    // no MT desta família o primeiro campo é o de segurar e o segundo é o do toque (visto rodando a varredura do firmware 1.1.1)
    if (tipo === 'MT') f.append(h('div', { class: 'slots' }, vaga('Ao tocar', 1), vaga('Ao segurar', 0)), ms('Tempo para contar como segurar', 'tempo', 10, 2000),
      ...(madcat && t.paws ? [toggle({ label: 'Apertar outra tecla no meio também conta como segurar', value: !!form.outra, onChange: (v) => { form.outra = v; } }), h('div', { class: 'slots' }, vaga('Toque duplo (opcional)', -1)),
        ...(form.duplo ? [stepper({ label: 'Espera do segundo toque', min: 10, max: 1000, step: 10, value: form.espera || 100, unit: 'ms', onChange: (v) => { form.espera = v; } })] : [])] : []));
    if (tipo === 'TGL') f.append(h('div', { class: 'slots' }, vaga('Tecla', 0)), ms('Tempo', 'tempo', 10, 2000));
    if (tipo === 'END') f.append(h('div', { class: 'slots' }, vaga('Ao soltar', 0)), ...(comAtraso ? [ms('Atraso', 'atraso', 0, 1000)] : []));
    if (tipo === 'MPT') f.append(h('div', { class: 'slots' }, [0, 1, 2].map((i) => h('div', {}, vaga(`Ponto ${i + 1}`, i), mm('Profundidade', i)))));
    if (tipo === 'DKS') { // 8 fases em ordem: 0 a 3 descendo, 4 a 7 subindo (tabela lida no firmware)
      const cel = (i, b) => h('button', { class: 'dks-cell' + ((form.fases[i] >> b) & 1 ? ' on' : ''), title: `${b < 4 ? 'Descendo' : 'Subindo'}, ponto ${(b % 4) + 1}`, onClick: () => { form.fases[i] ^= 1 << b; redesenhar(); } });
      f.append(h('div', { class: 'dks' }, h('span'), h('span', { class: 'dks-h' }, 'Descendo'), h('span', { class: 'dks-h' }, 'Subindo'), [0, 1, 2, 3].map((i) => [vaga(`Tecla ${i + 1}`, i), ...Array.from({ length: 8 }, (_, b) => cel(i, b))]).flat()),
        h('div', { class: 'slots' }, mm('Início do curso', 0), mm('Fim do curso', 1)));
    }
    f.append(h('div', { class: 'row tight' }, h('button', { onClick: salvar }, 'Salvar'), h('button', { class: 'ghost', onClick: () => { form = null; limpar(); } }, 'Cancelar')));
    return f;
  }
  function salvar() {
    const f = copia(form), n = tipo, falta = n === 'MT' || n === 'SOCD' ? f.teclas.some((c) => !c) : f.teclas && !f.teclas.some(Boolean);
    if (falta) return alert('Escolha todas as teclas antes de salvar.');
    if (n === 'DKS' && f.pontos[1] <= f.pontos[0]) return alert('O fim do curso precisa ser mais fundo que o início.');
    mudar(`${n} em ${teclas.join(' ')} ${JSON.stringify(f)}`, async () => {
      const mexidas = new Set(teclas);
      for (const k of teclas) { const x = tipoDe(d, k); if (x) (await t.tirarAvancada(k, x)).forEach((y) => mexidas.add(y)); } // um par antigo não pode ficar pela metade
      await t.gravarAvancada(teclas[0], n, f);
      await relerModos(t, d, [...mexidas]); form = null; limpar(); redesenhar();
    });
  }
  function excluir(k, n) { mudar(`excluir ${n} de ${k}`, async () => { await relerModos(t, d, await t.tirarAvancada(k, n)); form = null; redesenhar(); }); }
}

// ---- macros ----
// O teclado não devolve as ações gravadas: a cópia fica neste navegador, por teclado, perfil e tecla
const chaveMacro = (t, d, tecla) => `macro-v1-${t.info.placa}-${t.info.serie}-${d.perfil}-${tecla}`;
export const copiaMacro = (t, d, tecla, v) => { try { if (v) localStorage.setItem(chaveMacro(t, d, tecla), JSON.stringify(v)); return JSON.parse(localStorage.getItem(chaveMacro(t, d, tecla))); } catch { return null; } };
const MODOS = ['Um toque: executa', 'Um toque: repete sem parar; outro toque para', 'Segurar: repete; soltar para na hora', 'Segurar: repete; soltar termina o atual'];
let mac = null, macDono = '';

export function painelMacro({ t, d, tecla, mudar, redesenhar }) {
  const box = h('div', { class: 'content-av' });
  const comMacro = d.posicoes.map((p) => p.tecla).filter((k) => tipoDe(d, k) === 'MACRO');
  if (!tecla) box.append(h('div', { class: 'add-adv' }, 'Clique em uma tecla no teclado acima para configurar'));
  else {
    const id = chaveMacro(t, d, tecla);
    if (macDono !== id) { macDono = id; mac = { modo: 0, vezes: 1, intervalo: 0, acoes: [], ...copiaMacro(t, d, tecla) }; }
    const m = mac, lista = h('div', { class: 'rec-list' }), outra = tipoDe(d, tecla);
    const num = (v, min, max, f) => h('input', { type: 'number', class: 'num', min, max, value: v, onChange: (e) => { const x = Math.min(max, Math.max(min, Math.round(+e.target.value) || min)); e.target.value = x; f(x); } });
    const acoes = () => lista.replaceChildren(m.acoes.length ? h('div', { class: 'acts' }, m.acoes.map((a, i) => h('div', { class: 'act' }, num(a.tempo, 0, 4095, (x) => { a.tempo = x; }), h('span', { class: 'muted' }, 'ms'),
      h('span', { class: a.aperta ? 'down' : 'up' }, a.aperta ? '↓' : '↑'), h('b', {}, keyName(a.tecla)), h('button', { class: 'icon-btn', onClick: () => { m.acoes.splice(i, 1); acoes(); } }, '✕'))))
      : h('p', { class: 'muted center' }, 'Clique em "Iniciar gravação" e pressione as teclas no seu teclado.'));
    let gravando = false, antes = 0;
    const ouvir = (e) => {
      if (!lista.isConnected) return parar();
      const c = codeToHid(e.code); if (!c || e.repeat) return;
      e.preventDefault();
      if (m.acoes.length >= MACRO_ACOES) { parar(); return log(`Um macro tem no máximo ${MACRO_ACOES} ações.`); }
      const agora = performance.now();
      m.acoes.push({ tecla: c, tempo: m.acoes.length && antes ? Math.min(4095, Math.round(agora - antes)) : 0, aperta: e.type === 'keydown' });
      antes = agora; acoes();
    };
    const parar = () => { gravando = false; bt.textContent = 'Iniciar gravação'; bt.classList.remove('danger'); for (const ev of ['keydown', 'keyup']) window.removeEventListener(ev, ouvir, true); };
    const bt = h('button', { onClick: () => { if (gravando) return parar(); bt.blur(); gravando = true; antes = 0; bt.textContent = 'Parar gravação'; bt.classList.add('danger'); for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, ouvir, true); } }, 'Iniciar gravação');
    acoes();
    if (outra && outra !== 'MACRO') box.append(h('p', { class: 'warn' }, `Esta tecla já usa ${outra}. Salvar substitui a função atual.`));
    if (outra === 'MACRO' && !copiaMacro(t, d, tecla)) box.append(h('p', { class: 'warn' }, 'Esta tecla já tem um macro, gravado fora deste navegador. O teclado não mostra o conteúdo dele; salvar aqui substitui.'));
    box.append(h('div', { class: 'grid-btns' }, MODOS.map((n, i) => h('div', { class: 'mode-opt' + (m.modo === i ? ' on' : ''), onClick: () => { parar(); m.modo = i; redesenhar(); } }, n))),
      h('div', { class: 'row v1-listas' }, h('label', {}, 'Repetições ', num(m.vezes, 1, 65535, (x) => { m.vezes = x; })), h('label', {}, 'Intervalo entre repetições ', num(m.intervalo, 0, 65535, (x) => { m.intervalo = x; }), ' ms')),
      lista, h('div', { class: 'row v1-listas' }, bt, h('button', { class: 'ghost', onClick: () => { parar(); m.acoes = []; acoes(); } }, 'Limpar'),
        h('button', { onClick: () => {
          parar();
          if (!m.acoes.length) return alert('Grave pelo menos uma tecla antes de salvar.');
          const f = copia(m);
          mudar(`macro em ${tecla}: ${f.acoes.length} ações, modo ${f.modo}`, async () => {
            const mexidas = [tecla]; if (outra && outra !== 'MACRO') mexidas.push(...await t.tirarAvancada(tecla, outra));
            await t.gravarMacro(tecla, f); copiaMacro(t, d, tecla, f); await relerModos(t, d, [...new Set(mexidas)]); redesenhar();
          });
        } }, 'Salvar')));
  }
  if (comMacro.length) box.append(h('div', { class: 'adv-list' }, comMacro.map((k) => h('div', { class: 'adv-item' }, h('b', {}, nome(d.camadas[0][k])),
    h('button', { class: 'ghost small-btn', onClick: () => mudar(`excluir macro de ${k}`, async () => { await relerModos(t, d, await t.tirarAvancada(k, 'MACRO')); redesenhar(); }) }, 'Excluir')))));
  return box;
}
