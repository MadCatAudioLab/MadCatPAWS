// Gravação do firmware pelo app. Sequência medida no hub oficial em 23/12/2026 (2886 blocos, MK60):
//   08 01 modo de gravação · 08 02 [endereço 4][tamanho 2][até 56 bytes] · 08 03 valida (byte 2 = 1) · 08 04 volta ao normal
// O teclado devolve cada bloco igualzinho: aqui a resposta é comparada byte a byte (a rotina do SDK não confere).
// Fala direto com o WebHID, sem o SDK. Nada aqui baixa nem guarda .bin: o arquivo vem do computador da pessoa.
const BLOCO = 56, MODO_GRAVACAO = 0xff, INICIO_DADOS = 0x1000;
export const PLACA_MK60 = 0x00150004, PLACA_AE64 = 0x0030000a;
// Espaço do firmware e começo do programa, por tipo de processador. Medidos no MK60 (área 0x08008000 a 0x08030000) e no AE64 Pro (0x80020000 a 0x80060000); logo depois vem a cópia de reserva.
const ARM = { limite: 0x28000, valido: (u32, n) => { const pilha = u32(INICIO_DADOS), partida = u32(INICIO_DADOS + 4); return pilha >>> 20 === 0x200 && !!(partida & 1) && partida >= 0x08009000 && partida < 0x08008000 + n; } };
const RISCV = { limite: 0x40000, valido: (u32) => (u32(INICIO_DADOS) & 0xfff) === 0x197 && (u32(INICIO_DADOS + 4) & 0xfffff) === 0x18193 }; // auipc gp; addi gp,gp
// o tipo sai do começo do programa, para aceitar portes de outros modelos; a placa continua tendo de ser a do teclado
const tipo = (placa, u32) => (placa === PLACA_AE64 || (placa !== PLACA_MK60 && RISCV.valido(u32)) ? RISCV : ARM);

const CONHECIDOS = {
  '722563f7': 'Oficial 2.0.5.0',
  'bd0b792d': 'Oficial 2.0.9.0',
  '4a3d7864': 'MadCatPAWS v7 (sobre a 2.0.5.0)',
  '27cf293c': 'MadCatPAWS v8 (sobre a 2.0.5.0)',
  'a6326820': 'MadCatPAWS v9 (sobre a 2.0.5.0)',
  '9c7567fa': 'MadCatPAWS v10 (sobre a 2.0.5.0)',
  'd933a31d': 'MadCatPAWS v10 (sobre a 2.0.9.0)',
  '33cf3bbe': 'MadCatPAWS v11 (sobre a 2.0.9.0)',
  '31e3bab6': 'MadCatPAWS v20 (sobre a 2.0.9.0)',
  '666898e6': 'MadCatPAWS v19 (sobre a 2.0.9.0)',
  '66046ce3': 'Reescrita em C igual à oficial 2.0.9.0, sem funções novas (com a onda do L20)',
  '7d133314': 'Reescrita em C igual à oficial 2.0.9.0, sem funções novas',
  '70884ea1': 'MadCatPAWS v18 (sobre a 2.0.9.0)',
  '39a552b2': 'MadCatPAWS v17 (sobre a 2.0.9.0)',
  'c91837b4': 'MadCatPAWS v16 (sobre a 2.0.9.0)',
  'f8b123e7': 'MadCatPAWS v15 (sobre a 2.0.9.0)',
  '54cdaa73': 'MadCatPAWS v14 (sobre a 2.0.9.0)',
  '244493c4': 'MadCatPAWS v13 (sobre a 2.0.9.0)',
  '8fc55408': 'MadCatPAWS v12 (sobre a 2.0.9.0)',
  '1a3c6eca': 'MadCatPAWS v12, primeira montagem (sobre a 2.0.9.0)',
  '872a56bd': 'Oficial V0.0.5.0 do AE64 Pro',
  'e7e8a423': 'Oficial V0.1.0.0 do AE64 Pro',
  'c5a24f4c': 'MadCatPAWS v10 do AE64 Pro, só tap/hold (sobre a V0.0.5.0)',
  '03dc194d': 'Oficial 2.0.0.2 do VGN Flash Extreme',
  '44d7441e': 'Oficial 1.1.3.2 do VGN Flash Extreme',
  '6dd0a5b1': 'MadCatPAWS v10 do VGN Flash Extreme (sobre a 2.0.0.2)',
  '97c2b802': 'MadCatPAWS v10 do VGN Flash Extreme (sobre a 1.1.3.2)',
  '98a6074f': 'MadCatPAWS v10 do AE64 Pro, todas as funções (sobre a V0.0.5.0)',
};

const TABELA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
export function crc32(d) { let c = 0xffffffff; for (const b of d) c = TABELA[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

// confere o arquivo antes de tocar no teclado; joga erro com a explicação
export function examinar(bin, placa = PLACA_MK60) {
  if (bin.length < INICIO_DADOS + 0x200) throw new Error('O arquivo é pequeno demais para ser um firmware.');
  const v = new DataView(bin.buffer, bin.byteOffset, bin.byteLength), u32 = (o) => v.getUint32(o, true);
  if (u32(0) !== 0xbeaf5aa5) throw new Error('Este arquivo não é um firmware deste tipo de teclado.');
  if (u32(4) !== placa) throw new Error('Este firmware é de outro teclado.');
  if (u32(8) !== INICIO_DADOS || u32(12) !== bin.length - INICIO_DADOS) throw new Error('O arquivo está incompleto ou tem bytes a mais.');
  if (bin.length > tipo(placa, u32).limite) throw new Error('O firmware é maior que o espaço do teclado.');
  const crc = crc32(bin.subarray(INICIO_DADOS));
  if (crc !== u32(16)) throw new Error('O arquivo está corrompido: a soma de verificação não bate.');
  if (!tipo(placa, u32).valido(u32, bin.length)) throw new Error('O começo do programa não é válido.');
  const id = crc.toString(16).padStart(8, '0');
  return { id, nome: CONHECIDOS[id] ?? null, tamanho: bin.length };
}

// ---- enquanto grava, o SDK não pode reabrir o teclado sozinho. Este ouvinte entra antes do dele (o import roda primeiro) ----
export const gravacao = { ativa: false };
for (const ev of ['connect', 'disconnect']) {
  globalThis.navigator?.hid?.addEventListener(ev, (e) => { if (gravacao.ativa) e.stopImmediatePropagation(); }, { capture: true });
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const doProtocolo = (d) => d.collections?.some((c) => c.usagePage === 0xffb0 && c.usage === 1);

// uma conexão aberta: manda um pacote e espera a resposta que combina com ele
class Canal {
  constructor(dev) {
    this.dev = dev; this.quer = null;
    this.ouvir = (e) => { const r = new Uint8Array(64); r.set(new Uint8Array(e.data.buffer, e.data.byteOffset, Math.min(64, e.data.byteLength))); this.quer?.(r); };
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); return this; }
  async fechar() { this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  pedir(bytes, { ms = 1000, combina = (r) => r[0] === bytes[0] && r[1] === bytes[1] } = {}) {
    const p = new Uint8Array(64); p.set(bytes);
    return new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.quer = null; f(v); };
      const t = setTimeout(() => fim(ok, null), ms);
      this.quer = (r) => { if (combina(r)) fim(ok, r); };
      this.dev.sendReport(0, p).catch((e) => fim(falha, e));
    });
  }
  async info() {
    const r = await this.pedir([1, 2]);
    return r && { placa: ((r[4] << 24) | (r[5] << 16) | (r[6] << 8) | r[7]) >>> 0, versao: [...r.slice(8, 12)].join('.'), gravando: r[16] === MODO_GRAVACAO };
  }
}

// procura o teclado até ele responder no modo pedido
async function achar(hid, alvo, gravando, ms, escolher) {
  const fim = Date.now() + ms;
  let pediu = false;
  while (Date.now() < fim) {
    const lista = (await hid.getDevices()).filter((d) => doProtocolo(d) && d.vendorId === alvo.vendorId && d.productId === alvo.productId);
    for (const d of lista) {
      const c = new Canal(d);
      try {
        await c.abrir();
        const i = await c.info();
        if (i && i.gravando === gravando && i.placa === alvo.placa) return c;
      } catch {}
      await c.fechar();
    }
    // o Chrome pode exigir uma nova permissão quando o teclado reaparece
    if (!lista.length && !pediu && escolher && fim - Date.now() < ms - 6000) { pediu = true; await escolher(); return achar(hid, alvo, gravando, ms, null); }
    await espera(250);
  }
  return null;
}

// erro com a etapa: `gravacao` = o teclado ficou no modo de gravação e dá para tentar de novo
export class FalhaGravacao extends Error { constructor(msg, etapa) { super(msg); this.etapa = etapa; } }

// passo(etapa, fração). escolher() = botão que chama requestDevice (precisa de um clique)
export async function gravar({ hid, dev, bin, placa = PLACA_MK60, passo = () => {}, escolher = null, esperaMs = 25000 }) {
  examinar(bin, placa);
  const alvo = { vendorId: dev.vendorId, productId: dev.productId, placa };
  let c = null, etapa = 'antes';
  try {
    passo('entrar', 0);
    c = await new Canal(dev).abrir();
    const i = await c.info();
    if (!i) throw new FalhaGravacao('O teclado não respondeu. Nada foi gravado.', 'antes');
    if (i.placa !== placa) throw new FalhaGravacao('Este teclado não é o do firmware escolhido. Nada foi gravado.', 'antes');
    if (!i.gravando) {
      await c.pedir([8, 1], { ms: 3000 }).catch(() => null); // copia o firmware atual para a reserva, responde e desliga
      await c.fechar(); c = null;
      await espera(1500);
      c = await achar(hid, alvo, true, esperaMs, escolher);
      if (!c) throw new FalhaGravacao('O teclado não apareceu no modo de gravação. Nada foi gravado.', 'antes');
    }

    etapa = 'gravacao';
    for (let o = 0; o < bin.length; o += BLOCO) {
      const dados = bin.subarray(o, o + BLOCO), n = dados.length;
      const p = new Uint8Array(64);
      p.set([8, 2, o & 255, (o >> 8) & 255, (o >> 16) & 255, o >>> 24, n, 0]); p.set(dados, 8);
      let r = null;
      // sem resposta: manda o mesmo bloco de novo, até 3 vezes (igual ao hub)
      for (let v = 0; v < 3 && !r; v++) r = await c.pedir(p, { combina: (x) => x[0] === 8 && x[1] === 2 && (x[2] === 0xff || [2, 3, 4, 5].every((k) => x[k] === p[k])) });
      if (!r) throw new FalhaGravacao('O teclado parou de responder no meio da gravação.', 'gravacao');
      if (p.some((b, k) => b !== r[k])) throw new FalhaGravacao('O teclado recusou um bloco do firmware.', 'gravacao');
      passo('gravar', Math.min(1, (o + n) / bin.length));
    }

    passo('validar', 1);
    const ok = await c.pedir([8, 3], { ms: 8000 });
    if (ok?.[2] !== 1) throw new FalhaGravacao('O teclado não aprovou o firmware gravado.', 'gravacao');

    etapa = 'depois';
    passo('voltar', 1);
    await c.pedir([8, 4], { ms: 3000 }).catch(() => null);
    await c.fechar(); c = null;
    await espera(1000);
    c = await achar(hid, alvo, false, esperaMs, escolher);
    if (!c) throw new FalhaGravacao('O firmware foi gravado e aprovado, mas o teclado não reapareceu.', 'depois');
    const fim = await c.info();
    passo('pronto', 1);
    return fim;
  } catch (e) {
    if (e instanceof FalhaGravacao) throw e;
    throw new FalhaGravacao(`A conexão com o teclado caiu (${e?.message || e}).${etapa === 'antes' ? ' Nada foi gravado.' : ''}`, etapa);
  } finally {
    await c?.fechar();
  }
}
