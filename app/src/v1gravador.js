// Família antiga (v1): gravação de firmware pelo app. Ligada na 0.9.13: o que o hub oficial envia é igual a isto, byte a byte: captura de 27/12/2026, com o oficial 1.1.1 gravado num WIN 68 HE MAX DE VERDADE (1681 pacotes, 0 diferenças; as respostas do teclado passam nas conferências daqui). Falta este app gravar um teclado.
// Sequência, formatos e a conta da assinatura vêm do SDK público @sparklinkplayjoy/sdk-keyboard 1.0.25 (licença MIT, Copyright (c) @sparklinkplayjoy).
//   1 identificar · 8 pedir a senha da vez e 8 assinar · 9 apagar · 10 reiniciar no modo de gravação · 9 apagar o espaço · 12 blocos de 244 bytes · 14 soma do que ficou · 11 voltar ao programa
// ATENÇÃO, lido no firmware 1.1.1: o primeiro 9, ainda com o teclado normal, já marca o programa como inválido. Dali em diante o teclado só volta a digitar com uma gravação completa.
// O .bin desta família não diz de que placa é: por isso só entram arquivos conhecidos, pela SHA-256, e só na placa deles.
import { soma } from './v1.js';

export const GRAVADOR_V1 = true; // false esconde a tela em todos os teclados
const CONHECIDOS = {
  '2b4b63e80b2a434505afe231af8788e40faa4f1474a50e24da532ae46ed6e426': { placa: 167909634, tamanho: 101208, nome: 'Oficial 1.1.1 do WIN 60 HE MAX' },
  '5395b0cebc50a3ef6700c1afaffb79db6179a405ff2e3e575c52e5579bbc67c9': { placa: 167909634, tamanho: 106332, nome: 'MadCatPAWS v1 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  'a3a7e648657e42fb29ea120755261a87ee512efc8b9a49651f250fe113fcf118': { placa: 167909634, tamanho: 105840, nome: 'MadCatPAWS v2 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  '41504d5c81193197479cbf48838879b1b435135bd4f4d21f29aa1e1b4fbaeee8': { placa: 167909634, tamanho: 105536, nome: 'MadCatPAWS v7 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  '8a6c44ff0c7ab93a9acc9e0662bb3217fdd2017768bca9c32854acc9a6d71000': { placa: 167909634, tamanho: 105572, nome: 'MadCatPAWS v8 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  '2c916d01ceb2ea065f13fb226a743c4f3f79ae7da119816c24951e2cb45ead89': { placa: 167909634, tamanho: 104236, nome: 'MadCatPAWS v5 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  'e4bacf585ac89b105e1916a756a3f8e52d094df1691b4ed55370a381aa5c123c': { placa: 167909634, tamanho: 105980, nome: 'MadCatPAWS v9 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  'dad9a1a04265fc3437f74d00c021e93d312ab523fcae6bc6dcc293ec44accf58': { placa: 167909634, tamanho: 106216, nome: 'MadCatPAWS v10 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  '95ca4f348e3c8a264f30ae07b662fe27f1cf6e8352039b3de3a829291f11566c': { placa: 167909634, tamanho: 106300, nome: 'MadCatPAWS v11 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  '64b5bd76d360e134b87374d0a89477ffdfcd36258104cc16245779863bae5a60': { placa: 167909634, tamanho: 106092, nome: 'MadCatPAWS v12 do WIN 60 HE MAX (sobre a 1.1.1)', teste: true },
  '609a2a6f9f1af7773874ef4511d2357e0ae0385f9ce0e2136fae4fa8e139f76a': { placa: 100800769, tamanho: 101208, nome: 'Oficial 1.1.1 do WIN 68 HE MAX' },
  'd665f0bdb837564a4c342b7a1a43ddee46a174315c595d8e1582941e381072c3': { placa: 100800769, tamanho: 105644, nome: 'MadCatPAWS v8 do WIN 68 HE MAX (sobre a 1.1.1)', teste: true },
  'f844e1352638f9aca8303bc87061fff3e48c39b4160e89d6340b8c47e02fb0aa': { placa: 100800769, tamanho: 106052, nome: 'MadCatPAWS v9 do WIN 68 HE MAX (sobre a 1.1.1)', teste: true },
  'c2ffaca515305ec3cec7c52011d382f9a69d6559d7618ef2a69a8f91c15c30fc': { placa: 100800769, tamanho: 106292, nome: 'MadCatPAWS v10 do WIN 68 HE MAX (sobre a 1.1.1)', teste: true },
  '42e87cc4b277d64bb9c65706298817e0adc773293885cc0b9f0855832d6051e3': { placa: 100800769, tamanho: 106368, nome: 'MadCatPAWS v11 do WIN 68 HE MAX (sobre a 1.1.1)', teste: true },
  'bba810d0d295a1699428df69b3cd798778c3a809ad632caf97bf92c8fa17e8d5': { placa: 100800769, tamanho: 106172, nome: 'MadCatPAWS v12 do WIN 68 HE MAX (sobre a 1.1.1)', teste: true },
};
const BLOCO = 244, LIMITE = 0x1a000, FF = 255;
const FOLGA = 5; // ms entre a resposta de um bloco e o próximo: o hub nunca espera menos que isso
const LIBERA = { senha: 2, apagar: 3, reiniciar: 4, voltar: 5, gravar: 6 };

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
// confere o arquivo antes de tocar no teclado; joga erro com a explicação
export async function examinarV1(bin, placa) {
  const sha = hex(await crypto.subtle.digest('SHA-256', bin)), f = CONHECIDOS[sha];
  if (!f || bin.length !== f.tamanho) throw new Error('Este arquivo não é um firmware que o app conhece para esta família. Nada foi gravado.');
  if (f.placa !== placa) throw new Error('Este firmware é de outro teclado.');
  if (bin.length > LIMITE) throw new Error('O firmware é maior que o espaço do teclado.');
  return { ...f, sha };
}

// ---- assinatura (a mesma conta do SDK) ----
const CHAVE = [1732584193, 4023233417, 2562383102, 271733878], SAL = [1696822273, 1930445398, 4020996557, 3130580222];
const tea = ([a, b], k) => { let s = 0; for (let i = 0; i < 16; i++) { s = (s + 0x9e3779b9) >>> 0; a = (a + (((b << 4) + k[0]) ^ (b + s) ^ ((b >>> 5) + k[1]))) >>> 0; b = (b + (((a << 4) + k[2]) ^ (a + s) ^ ((a >>> 5) + k[3]))) >>> 0; } return [a, b]; };
function volta(s, k) { [s[0], s[1]] = tea([s[0], s[1]], k); [s[1], s[2]] = tea([s[1], s[2]], k); [s[2], s[3]] = tea([s[2], s[3]], k); [s[3], s[0]] = tea([s[3], s[0]], k); }
export function assinar(dados, tipo) {
  const v = new DataView(Uint8Array.from(dados).buffer), s = [0, 4, 8, 12].map((i) => v.getUint32(i, true)), k = [...CHAVE], r = SAL;
  volta(s, k);
  k[0] = (((k[0] & s[0]) | (~k[0] & r[0])) >>> 0) + tipo;
  k[1] = (((k[1] & r[1]) | (-1930445399 & s[1])) >>> 0) + tipo;
  k[2] = ((k[2] ^ s[2] ^ r[2]) >>> 0) + tipo;
  k[3] = ((s[3] ^ (1164387073 | k[3])) >>> 0) + tipo;
  volta(s, k);
  return s.flatMap((x) => [x & 255, (x >>> 8) & 255, (x >>> 16) & 255, x >>> 24]);
}
export function crcV1(d) { let c = 0; for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? (c >> 1) ^ 0x8408 : c >> 1; } return c; }

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const le = (n, bytes) => Array.from({ length: bytes }, (_, i) => (n >>> (i * 8)) & 255);
export class FalhaV1 extends Error { constructor(msg, etapa) { super(msg); this.etapa = etapa; } }

class Canal {
  constructor(dev) { this.dev = dev; this.quer = null; this.ouvir = (e) => this.quer?.(new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice()); }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); return this; }
  async fechar() { this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  // manda um comando, em quantos pacotes de 64 precisar, e devolve os dados da resposta já conferida; null = sem resposta
  pedir(cmd, dados, ms = 1000) {
    const tudo = new Uint8Array(Math.ceil((dados.length + 4) / 64) * 64);
    tudo.set([0x5c, dados.length, cmd, soma(dados.length, cmd, dados.at(-1)), ...dados]);
    return new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.quer = null; f(v); };
      const t = setTimeout(() => fim(ok, null), ms);
      this.quer = (r) => {
        if (r[0] !== 0x5c || (r[2] !== (cmd | 0x80) && !(r[2] === FF && r[1] === 2 && r[5] === cmd))) return;
        const n = r[1], d = r.slice(4, 4 + n);
        if (n < 1 || n > 60 || r[3] !== soma(n, r[2], d[n - 1])) return fim(falha, new Error('resposta corrompida'));
        if (r[2] === FF || d[0] !== 0) return fim(falha, new Error(`o teclado recusou o comando ${cmd}`));
        fim(ok, d);
      };
      (async () => { for (let i = 0; i < tudo.length; i += 64) await this.dev.sendReport(0, tudo.slice(i, i + 64)); })().catch((e) => fim(falha, e));
    });
  }
  async info() {
    const d = await this.pedir(1, [1, 2, 3, 4, FF, FF]);
    return d?.length >= 36 ? { placa: (d[1] | (d[2] << 8) | (d[3] << 16) | (d[4] << 24)) >>> 0, gravando: d[7] === FF, serie: [...d.slice(9, 25)], versao: new TextDecoder().decode(d.slice(26, 37)).replace(/[^\x20-\x7e]/g, '').trim() } : null;
  }
  async libera(tipo, serie) {
    const pede = async (t, base) => { const d = await this.pedir(8, [t, 16, ...assinar(base, t), 16, ...base, FF, FF, FF, FF]); if (!d || d.length < 19) throw new Error('o teclado não respondeu à assinatura'); return [...d.slice(3, 19)]; };
    const senha = await pede(LIBERA.senha, serie); await espera(10);
    await pede(tipo, senha); await espera(10);
  }
}

const daFamilia = (d) => d.collections?.some((c) => c.usagePage === 0xffa0 && c.usage === 1);
const mesmaSerie = (a, b) => a.every((x, i) => x === b[i]);
// procura o teclado até ele responder no modo pedido
async function achar(hid, alvo, gravando, ms, escolher) {
  const fim = Date.now() + ms; let pediu = false;
  while (Date.now() < fim) {
    const lista = (await hid.getDevices()).filter((d) => daFamilia(d) && d.vendorId === alvo.vendorId && d.productId === alvo.productId);
    for (const d of lista) {
      const c = new Canal(d);
      try { await c.abrir(); const i = await c.info(); if (i && i.gravando === gravando && (i.placa === alvo.placa || mesmaSerie(i.serie, alvo.serie))) return [c, i]; } catch {}
      await c.fechar();
    }
    // o Chrome pode exigir uma nova permissão quando o teclado reaparece
    if (!lista.length && !pediu && escolher && fim - Date.now() < ms - 3000) { pediu = true; await escolher(gravando); return achar(hid, alvo, gravando, ms, null); }
    await espera(250);
  }
  return null;
}

// etapa do erro: 'antes' = nada mudou; 'gravacao' = o teclado precisa receber o firmware inteiro; 'depois' = gravado, só não voltou
// alvo: placa e série de uma tentativa anterior. parado: ela já tinha apagado o programa, então nenhum erro daqui pode dizer que nada mudou
export async function gravarV1({ hid, dev, bin, alvo = null, parado = false, aoAchar = () => {}, passo = () => {}, escolher = null, esperaMs = 25000 }) {
  let c = null, etapa = parado ? 'gravacao' : 'antes';
  const erro = (m) => new FalhaV1(m, etapa);
  try {
    passo('entrar', 0);
    c = await new Canal(dev).abrir();
    let i = await c.info();
    if (!i) throw erro(`O teclado não respondeu.${parado ? '' : ' Nada foi gravado.'}`);
    if (!(alvo && i.gravando && mesmaSerie(i.serie, alvo.serie))) alvo = { vendorId: dev.vendorId, productId: dev.productId, placa: i.placa, serie: i.serie };
    await examinarV1(bin, alvo.placa);
    aoAchar(alvo);
    if (!i.gravando) {
      await c.libera(LIBERA.apagar, i.serie); // recusou a assinatura? para aqui, sem ter mudado nada
      etapa = 'gravacao';
      if (!await c.pedir(9, [0, 0, 0, 0, 0, 0, 0, 0, FF], 5000)) throw erro('O teclado não respondeu ao preparar a gravação.');
      await espera(10);
      await c.libera(LIBERA.reiniciar, i.serie);
      await c.pedir(10, [FF, FF], 1500).catch(() => null); // reinicia: pode nem dar tempo de responder
      await c.fechar(); c = null;
      await espera(1500);
      const r = await achar(hid, alvo, true, esperaMs, escolher);
      if (!r) throw erro('O teclado não apareceu no modo de gravação.');
      [c, i] = r;
    } else etapa = 'gravacao';

    const total = new Uint8Array(Math.ceil(bin.length / 512) * 512).fill(FF); total.set(bin);
    passo('apagar', 0);
    await c.libera(LIBERA.apagar, i.serie);
    if (!await c.pedir(9, [0, 0, 0, 0, ...le(total.length, 4), FF], 10000)) throw erro('O teclado não respondeu ao apagar o espaço do firmware.');
    await espera(100);
    await c.libera(LIBERA.gravar, i.serie);
    for (let o = 0; o < total.length;) {
      const n = Math.min(BLOCO, total.length - o), dados = Array(BLOCO).fill(FF); total.subarray(o, o + n).forEach((b, k) => { dados[k] = b; });
      const r = await c.pedir(12, [...le(o, 4), ...le(n, 2), ...dados], 5000);
      // sem reenvio: se a resposta se perde, não dá para saber se o bloco entrou; melhor recomeçar do zero
      if (!r) throw erro('O teclado parou de responder no meio da gravação.');
      const onde = ((r[1] | (r[2] << 8) | (r[3] << 16) | (r[4] << 24)) >>> 0) + (r[5] | (r[6] << 8));
      if (onde !== o + n) throw erro('O teclado não confirmou um bloco do firmware.');
      o += n; passo('gravar', o / total.length); await espera(FOLGA);
    }
    passo('validar', 1);
    await espera(20);
    const crc = crcV1(total), v = await c.pedir(14, [0, 0, 0, 0, ...le(total.length, 4), FF, FF], 8000);
    if (!v || (v[9] | (v[10] << 8)) !== crc) throw erro('A conferência do que foi gravado não bateu.');
    passo('voltar', 1);
    await c.libera(LIBERA.voltar, i.serie);
    etapa = 'depois';
    await c.pedir(11, [0, 0, 0, 0, ...le(total.length, 4), ...le(crc, 2)], 1500).catch(() => null);
    await c.fechar(); c = null;
    await espera(1500);
    const r = await achar(hid, alvo, false, esperaMs, escolher);
    if (!r) throw erro('O firmware foi gravado e conferido, mas o teclado não reapareceu.');
    [c, i] = r;
    passo('pronto', 1);
    return i;
  } catch (e) {
    if (e instanceof FalhaV1) throw e;
    throw erro(`A gravação parou (${e?.message || e}).${etapa === 'antes' ? ' Nada foi gravado.' : ''}`);
  } finally { await c?.fechar(); }
}
