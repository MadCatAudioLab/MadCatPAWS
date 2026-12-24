#!/usr/bin/env python3
"""layouts-qmk.json (baixado por tools/puxar-layouts-qmk.js no Console do qmk.top) -> app/src/v3layouts.json.
Uso: tools/layouts-qmk.py layouts-qmk.json
Saída: d = desenhos, cada um uma lista [lugar, x, y, largura, altura, ...] em 1/20 de tecla; m = número do modelo -> desenho; s = lugares de fábrica sem tecla no desenho."""
import collections, json, statistics, sys
from pathlib import Path

def arred(n):  # passo de 1/20, puxando para quartos de tecla
    q, e = round(n * 4) * 5, round(n * 20)
    return q if abs(q - e) <= 1 else e


def casar(g, m):
    """Tecla do desenho sem par e lugar de fábrica sem tecla, na mesma fileira e na mesma quantidade: são as mesmas, na ordem."""
    lug, sobra, giros = list(m['lugares']), list(m['sobram']), separar(g)[1]
    por_y = collections.defaultdict(list)
    for i, k in enumerate(g):
        if i not in giros: por_y[k[2]].append(i)
    for y, l in por_y.items():
        postos = [lug[i] % 6 for i in l if lug[i] >= 0]
        if len(postos) < 5: continue
        fila = collections.Counter(postos).most_common(1)[0][0]
        falta = sorted((i for i in l if lug[i] < 0), key=lambda i: g[i][1]); livre = sorted(s for s in sobra if s % 6 == fila)
        if falta and len(falta) == len(livre):
            for i, s in zip(falta, livre): lug[i] = s; sobra.remove(s)
    return lug, sobra


def separar(g):
    """Índices das partes de botão giratório: marcadas no site, muito estreitas ou várias no mesmo ponto."""
    comum = statistics.mode(k[3] for k in g if not k[6]); pontos = collections.Counter((k[1], k[2]) for k in g)
    return comum, {i for i, k in enumerate(g) if k[6] or k[3] < comum * 0.65 or pontos[k[1], k[2]] > 1}


def medir(g, lug):
    l1, giros = separar(g)
    passos = [b[1] - a[1] for a in g for b in g if a[2] == b[2] and abs(a[3] - l1) < 2 and abs(b[3] - l1) < 2 and 0 < b[1] - a[1] < l1 * 1.7]
    p = statistics.mode(passos) if passos else l1 * 1.15
    vao, x0, y0 = p - l1, min(k[1] for k in g), min(k[2] for k in g)
    fileiras, sai = collections.defaultdict(list), []
    for i, (k, s) in enumerate(zip(g, lug)):
        if i in giros: fileiras[k[2]].append((k, s))
        elif s >= 0: sai.append([s, *map(arred, ((k[1] - x0) / p, (k[2] - y0) / p, (k[3] + vao) / p, (k[4] + vao) / p))])
    # botão giratório: fatias deitadas (a da direita em cima), porque em pé o nome não cabe
    for y, l in fileiras.items():
        l.sort(key=lambda t: t[0][1]); grupos = [[l[0]]]
        for t in l[1:]:
            a = grupos[-1][-1][0]
            grupos[-1].append(t) if t[0][1] - a[1] - a[3] < l1 * 0.3 and len(grupos[-1]) < 3 else grupos.append([t])
        for gr in grupos:
            n, h = len(gr), max(20, arred((max(k[4] for k, _ in gr) + vao) / p))
            for i, (k, s) in enumerate(gr):
                if s >= 0: sai.append([s, arred((gr[0][0][1] - x0) / p), arred((y - y0) / p) + round((n - 1 - i) * 20 / n), 20 if n > 1 or k[3] < l1 else arred((k[3] + vao) / p), round((n - i) * 20 / n) - round((n - 1 - i) * 20 / n) if n > 1 else h])
    for k in sai:
        if 17 <= k[4] <= 24 and k[4] != 20: k[4] = 20  # vão entre fileiras diferente do vão entre colunas
    sai.sort(key=lambda k: (k[2], k[1]))
    # sobras do arredondamento, até 1/4 de tecla: encosta na vizinha da fileira, ou corta a maior das duas
    for i, a in enumerate(sai):
        for b in sai[i + 1:]:
            if a[2] == b[2] and cruzam(a, b) and a[1] + a[3] - b[1] <= 8: b[1] = a[1] + a[3]
    for i, a in enumerate(sai):
        for b in sai[i + 1:]:
            if not cruzam(a, b): continue
            e, d = sorted((a, b), key=lambda k: k[1]); c, x = sorted((a, b), key=lambda k: k[2])
            ox, oy = e[1] + e[3] - d[1], c[2] + c[4] - x[2]
            if ox <= 5 and ox <= oy:
                if e[3] >= d[3]: e[3] -= ox
                else: d[1] += ox; d[3] -= ox
            elif oy <= 5: c[4] -= oy
    return sai


def cruzam(a, b):
    return a[1] + a[3] > b[1] and b[1] + b[3] > a[1] and a[2] + a[4] > b[2] and b[2] + b[4] > a[2]


def main():
    e = json.load(open(sys.argv[1])); raiz = Path(__file__).resolve().parent.parent
    d, m, sobras, fora = [], {}, {}, []
    ach = {}
    for num, mod in e['modelos'].items():
        g = e['desenhos'][mod['desenho']]; lug, sobra = casar(g, mod)
        falta = sum(s < 0 for i, s in enumerate(lug) if i not in separar(g)[1])
        if falta > 4 or len(g) < 12: fora.append(int(num)); continue  # não dá para confiar neste desenho
        l = medir(g, lug); ch = json.dumps(l)
        if any(cruzam(a, b) for i, a in enumerate(l) for b in l[i + 1:]): fora.append(int(num)); continue
        if not (len({k[0] for k in l}) == len(l) and all(0 <= k[0] < 126 and k[3] > 5 and k[4] > 5 for k in l)): print("ruim", num, mod["desenho"], len(l) - len({k[0] for k in l})); fora.append(int(num)); continue
        if ch not in ach: ach[ch] = len(d); d.append([x for k in l for x in k])
        m[num] = ach[ch]
        if sobra: sobras[num] = sobra
    (raiz / 'app/src/v3layouts.json').write_text(json.dumps({'d': d, 'm': m, 's': sobras}, separators=(',', ':')))
    print(len(m), 'modelos,', len(d), 'desenhos; fora:', fora)


main()
