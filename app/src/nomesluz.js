// Nome de cada efeito de luz nos teclados em que a ordem é conhecida. Os outros continuam só com L1, L2…
// VGN com 21 efeitos: números e nomes do programa oficial (hub.vgnlab.com, 26/12/2026), traduzidos por nós. Bate com o firmware (o fixo é o L21)
// e com o Log de um Flash Extreme de verdade. O hub tem outra ordem, de 20 efeitos, que não sabemos a que modelo pertence: sem 21, sem nome.
const VGN = new Set(['1ca6:103', '1ca6:104', '1ca6:105', '391d:2002']);
const NOMES_VGN = ['Ondulação suave', 'Maré', 'Ondas de luz', 'Tempestade giratória', 'Arco-íris da sorte', 'Arco-íris brilhante', 'Brilho cintilante', 'Janela em movimento', 'Transformação em onda', 'Metamorfose', 'Nuvens correntes',
  'Curva senoidal', 'Flores desabrochando', 'Mosaico colorido', 'Chuva', 'Salto sem fim', 'Neve sem rastro', 'Neve e ameixeira', 'Laser nas nuvens', 'Ondulação na água', 'Sempre acesa'];
export const nomesLuz = (dev, area, total) => (area === 0 && total === 21 && VGN.has(`${dev?.vendorId?.toString(16)}:${dev?.productId?.toString(16)}`) ? NOMES_VGN : null);
