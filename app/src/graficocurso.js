// gráfico do curso ao vivo (calibração): 0 a 4 mm, os últimos segundos correndo para a esquerda
import { h } from './ui.js';
import { cor } from './tema.js';

const X0 = 58, Y0 = 10, MM = 4, JANELA = 9000; // margens, mm, ms
// L e A: largura e altura em px
export function graficoCurso({ L = 620, A = 220 } = {}) {
  const cv = h('canvas', { class: 'grafico-curso', role: 'img', 'aria-label': 'Curso da tecla apertada, em milímetros' });
  const e = Math.min(3, window.devicePixelRatio || 1), g = cv.getContext('2d');
  cv.style.width = `${L}px`; cv.style.aspectRatio = `${L} / ${A}`;
  cv.width = L * e; cv.height = A * e; g.scale(e, e);
  const y = (mm) => Y0 + (A - 2 * Y0) * (1 - Math.min(MM, mm) / MM);
  let pts = [], ini = 0, grade = null;
  function desenhar(agora = 0) {
    g.clearRect(0, 0, L, A);
    if (grade) g.drawImage(grade, 0, 0, L, A); else fazerGrade();
    if (pts.length < 2) return;
    curva(agora);
  }
  function fazerGrade() {
    g.font = '11px Inter, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let mm = 0; mm <= MM; mm += 0.5) {
      g.fillStyle = cor('muted'); g.fillText(`${mm.toFixed(2)} mm`, X0 - 8, y(mm));
      g.fillStyle = mm ? cor('chip') : cor('forte'); g.fillRect(X0, y(mm), L - X0, 1);
    }
    grade = document.createElement('canvas'); grade.width = cv.width; grade.height = cv.height; grade.getContext('2d').drawImage(cv, 0, 0);
  }
  function curva(agora) {
    const de = Math.max(ini, agora - JANELA), x = (t) => X0 + ((t - de) / JANELA) * (L - X0);
    g.save(); g.beginPath(); g.rect(X0, 0, L - X0, A); g.clip();
    const cam = () => { g.beginPath(); pts.forEach(([t, mm], i) => g[i ? 'lineTo' : 'moveTo'](x(t), y(mm))); };
    cam(); g.lineTo(x(pts[pts.length - 1][0]), y(0)); g.lineTo(x(pts[0][0]), y(0)); g.closePath();
    const gr = g.createLinearGradient(0, y(MM), 0, y(0)); gr.addColorStop(0, `${cor('forte')}d0`); gr.addColorStop(1, `${cor('forte')}10`);
    g.fillStyle = gr; g.fill();
    cam(); g.strokeStyle = cor('acionada'); g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); g.restore();
  }
  desenhar();
  addEventListener('mctema', function refazer() { if (!cv.isConnected) return removeEventListener('mctema', refazer); grade = null; desenhar(performance.now()); });
  return {
    el: cv,
    limpar() { pts = []; ini = 0; desenhar(); },
    ponto(mm) {
      const t = performance.now(), u = pts.length; ini ||= t;
      // trecho parado: estica o último ponto em vez de juntar pontos iguais
      if (u > 1 && pts[u - 1][1] === mm && pts[u - 2][1] === mm) pts[u - 1][0] = t; else pts.push([t, mm]);
      while (pts.length > 2 && pts[1][0] < t - JANELA) pts.shift();
      desenhar(t);
    },
  };
}
