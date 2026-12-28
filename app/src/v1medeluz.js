// Ritmo da luz no teclado de verdade (firmware modificado da v1, v9 em diante). Cada quadro traz o número e a hora, no relógio do próprio teclado,
// de quando foi aos LEDs: a maior distância entre dois quadros seguidos diz se a luz parou, sem depender da pressa do navegador. O normal é 20 ms.
const PERIODO = 20, RESUMO = 60000, CALMA = 2000;
const ms = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

export function medidorDeLuz(anota) {
  let ant = null, desde = null, comeco = null, s, teclas = 0;
  const zera = () => { s = { quadros: 0, soma: 0, maior: 0, p30: 0, p50: 0, perdidos: 0, lista: [] }; teclas = 0; comeco = null; };
  const fecha = (agora) => {
    if (s.quadros >= 100) anota(`v1 ritmo da luz (${Math.round((agora - comeco) / 1000)} s): ${s.quadros} quadros, média ${ms(s.soma / s.quadros)} ms, maior pausa ${ms(s.maior)} ms; acima de 30 ms: ${s.p30}; acima de 50 ms: ${s.p50}${s.lista.length ? ` (${s.lista.join(', ')})` : ''}; quadros que o app não leu: ${s.perdidos}; teclas digitadas: ${teclas}.`);
    zera();
  };
  zera();
  return {
    tecla() { teclas++; },
    // leitura interrompida (outra tela, ajuste sendo gravado): fecha o que tinha. Ao voltar, espera 2 s, porque o teclado salva os ajustes logo depois
    corta(agora) { if (desde !== null) fecha(agora); ant = desde = null; },
    ve(n, hora, agora) {
      desde ??= agora;
      if (agora - desde < CALMA) return;
      comeco ??= agora;
      if (ant && agora - ant.em < 1000) {
        const dn = (n - ant.n) & 255; if (!dn) return;
        const dt = (hora - ant.hora) & 65535, pausa = dt - (dn - 1) * PERIODO; // quadros que o app pulou contam como normais
        if (dt < 2000) {
          s.quadros += dn; s.soma += dt; s.perdidos += dn - 1; s.maior = Math.max(s.maior, pausa);
          if (pausa > 30) s.p30++; if (pausa > 50) { s.p50++; if (s.lista.length < 8) s.lista.push(pausa); }
        }
      }
      ant = { n, hora, em: agora };
      if (agora - comeco >= RESUMO) fecha(agora);
    },
  };
}
