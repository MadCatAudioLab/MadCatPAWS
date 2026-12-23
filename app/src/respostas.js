// O SDK entrega ao comando em espera o primeiro pacote que chegar, sem conferir se é a resposta dele. Um aviso do teclado
// (ex.: troca de perfil) no meio da leitura trocava as respostas: o formato das teclas virava código ("0x52a0") e sumia uma fileira.
// O teclado repete o começo do comando na resposta (medido na captura de 23/12/2026). Aqui só passa a resposta que combina;
// os avisos continuam chegando aos ouvintes do SDK (switchConfig, luz).
const REPETE = { 0x0305: 3, 0x0301: 4, 0x0303: 5 }; // formato: fileira; códigos: camada e fileira. Nos outros, só o comando (2 bytes)

export function combina(p, r) {
  if (r[0] !== p[0]) return false;
  if (r[1] === 0xff && p[1] !== 0xff) return true; // comando que o teclado não tem
  const n = REPETE[(p[0] << 8) | p[1]] ?? 2;
  for (let k = 1; k < n; k++) if (r[k] !== p[k]) return false;
  return true;
}

export function conferirRespostas(kb) {
  const hs = kb.deviceBase?.hidService, original = hs?.sendReportAndWaitResponse;
  if (typeof original !== 'function') return false;
  hs.sendReportAndWaitResponse = async function (p, hora, ms = 1000) {
    if (!(p instanceof Uint8Array) || p[0] === 0x5c || !this.device) return original.call(this, p, hora, ms);
    const dev = this.device;
    for (let vez = 0; vez < 3; vez++) { // o SDK também tenta 3 vezes
      const r = await new Promise((ok, falha) => {
        const fim = (f, v) => { clearTimeout(t); dev.removeEventListener('inputreport', ouvir); f(v); };
        const ouvir = (e) => { if (combina(p, new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength))) fim(ok, e.data); };
        const t = setTimeout(() => fim(ok, null), ms);
        dev.addEventListener('inputreport', ouvir);
        dev.sendReport(0, p).catch((e) => fim(falha, e));
      });
      if (r) return r;
    }
    return null;
  };
  return true;
}
