#!/usr/bin/env python3
"""Modelos MonsGeek lidos do hub oficial (app.monsgeek.com) em 02/01/2027 -> v3layouts.json, v3fichas.json e v3nomes.json.
Só fatos: medidas das teclas, lugar delas no mapa de fábrica, switches oferecidos e limites. Nenhum código do site.
Rodar depois de tools/layouts-qmk.py, que refaz o v3layouts.json inteiro."""
import importlib.util, json, re
from pathlib import Path
raiz = Path(__file__).resolve().parent.parent; src = raiz / 'app/src'
e = importlib.util.spec_from_file_location('lq', raiz / 'tools/layouts-qmk.py'); lq = importlib.util.module_from_spec(e)
exec(compile((raiz / 'tools/layouts-qmk.py').read_text().rsplit('\nmain()', 1)[0], 'layouts-qmk.py', 'exec'), lq.__dict__)
L, F, N = (json.loads((src / f).read_text()) for f in ('v3layouts.json', 'v3fichas.json', 'v3nomes.json'))

# fileira = (y, "lugar[@x][:largura[xaltura]][K]"): sem @x, encosta na anterior (vão de 6). "8-74" = de 6 em 6, teclas de 40. K = parte do botão giratório
def ler(fileiras):
    g, lug = [], []
    for y, s in fileiras:
        x = 1
        for p in s.split():
            a, b, xx, w, h, k = re.fullmatch(r'(\d+)(?:-(\d+))?(?:@(\d+))?(?::(\d+)(?:x(\d+))?)?(K?)', p).groups()
            x = int(xx) if xx else x; w, h = int(w or 40), int(h or 40)
            for l in range(int(a), int(b or a) + 1, 6): g.append([0, x, y, w, h, '', bool(k)]); lug.append(l); x += w + 6
    return g, lug

# FUN60: o lugar das teclas é o do hub; as larguras são as de um 60% comum (em 1/20 de tecla), porque as do hub são arredondadas e deixam a borda direita torta
def exato(fileiras):
    l = []
    for n, s in enumerate(fileiras):
        x = 0
        for p in s.split():
            a, b, xx, w, h = re.fullmatch(r'(\d+)(?:-(\d+))?(?:@(\d+))?(?::(\d+)(?:x(\d+))?)?', p).groups()
            x = int(xx) if xx else x; w = int(w or 20)
            for k in range(int(a), int(b or a) + 1, 6): l.append([k, x, n * 20, w, int(h or 20)]); x += w
        assert x == 300 or (x == 275 and n == 2), (n, x)
    return l
def fun60(*l): return exato(['1-73 79:40', '2:30 8-74 80:30', '3:35 9-69 81:45', '4:45 16-70 76:55', '5:25 %d:25 %d:25 41:125 %d:25 %d:25 %d:25 %d:25' % l])
def m1iso(baixo, a, c): return [(0, f'{a}@721:17x52K 92@738:18x52K {c}@756:17x52K'), (11, '0 6-24@60 30-48@258 54-72@456 78@653'), (66, '1-73 79:94 85@727'), (112, '2:66 8-74 81@631:62x86 86@727'), (158, '3:72 9-75 87@727'), (204, '4:48 10:43 16-70@101 76:98 88@727'), (212, '82@673'), (250, baixo + ' 41:312 59 65 71'), (258, '77@627 83 89')]
ISO60 = exato(['1-73 79:40', '2:30 8-74 81@275:25x40', '3:35 9-75', '4:25 10-70 76:55', '5:25 17:25 23:25 41:125 65:25 71:25 77:25 83:25'])
JP60 = exato(['1-73 80 79', '2:30 8-74 81@275:25x40', '3:35 9-75', '4:40 16-76 82:40', '5:25 11 17:25 23 47:100 59:20 65:22 71:23 77:22 83:23'])
DESENHOS = [
    (fun60(17, 23, 65, 71, 77, 83), [2304, 2305, 2306, 2381, 2299, 2387, 2464, 2600, 2785, 3299, 4294, 3906]),
    (fun60(17, 23, 59, 65, 71, 77), [2307, 2352]), (fun60(11, 17, 59, 65, 71, 77), [3853]),
    (ISO60, [3722, 4372]), (JP60, [4180]),
    ([(1, '1-73 79:94 85'), (47, '2:80 8-74 81@639:54x86 86'), (93, '3:80 9-75 87@699'), (139, '4:48 10-70 76:86 82 88'), (185, '5:48 11:48 17:48 41:300 59 65 71 77 83 89')], [3429]),
    ([(1, '0-72 78:106 84'), (47, '1:66 7-73 79:80 85'), (93, '2:72 8-68 80:120 86'), (139, '3:92 15-69@100 75:99 81 87'), (185, '4:48 10:48 16:48 40:312 58 64 70 76@619 82 88')], [3147]),
    ([(0, '0@0 6-24@62 30-48@258 54-72@454 78@650 84@704 90 87'), (55, '1-73@0 79:92 85@704 91 93'), (101, '2@0:66 8-74 80:66 86@704 92 94'), (147, '3@0:72 9-69 81:106'), (193, '4@0:92 16-70@99 76:131 88@750'), (239, '5@0:48 11:48 17:48 41:312 59:48 65:48 71:48 77:48 83@704 89 95')], [4088]),
    (m1iso('5:48 17:48 23:48', 90, 91), [2536]), (m1iso('5:48 11:48 17:48', 91, 90), [4158, 4211]),
    ([(0, '90@721:17x52K 92@738:18x52K 91@756:17x52K'), (10, '0 6-24@58 30-48@256 54-72@454 78@649'), (65, '1-73 79:90 85@727'), (111, '2:66 8-74 80:64 86@727'), (157, '3:72 9-69 81:104 87@727'), (203, '4:93 16-70@100 76:99 88@727'), (211, '82@673'), (249, '5:48 17:48 23:48 41:312 59 65 71'), (257, '77@627 83 89')], [2247, 2679]),
]
SOBRAS = {i: [96, 97] for i in (2536, 4158, 4211, 2247, 2679)}  # brilho e velocidade: no mapa, sem tecla no desenho
IGUAIS = {2811: [3091, 3269, 3270, 3463, 3460, 2721, 3099], 2949: [4212], 2739: [3245]}  # mesmo desenho e mesmos lugares, conferidos no hub
for f, ids in DESENHOS:
    l = f if isinstance(f[0], list) else lq.medir(*ler(f)); assert len({k[0] for k in l}) == len(l), ids
    assert not any(lq.cruzam(a, b) for i, a in enumerate(l) for b in l[i + 1:]), ids
    l = [x for k in l for x in k]
    if l not in L['d']: L['d'].append(l)
    for i in ids: L['m'][str(i)] = L['d'].index(l)
for i, s in SOBRAS.items(): L['s'][str(i)] = s
for a, ids in IGUAIS.items():
    for i in ids:
        L['m'][str(i)] = L['m'][str(a)]
        if str(a) in L['s']: L['s'][str(i)] = L['s'][str(a)]

# nomes que faltavam (o hub trata a 2721 como Verve68)
for i, n in {3853: 'FUN60 Ultra TMR', 2600: 'FUN60 PRO', 4294: 'FUN60 PRO', 2785: 'FUN60 PRO', 3299: 'FUN60 MAX', 3906: 'FUN60 MAX', 3722: 'FUN60 PRO ISO', 4372: 'FUN60 PRO ISO', 4180: 'FUN60 Pro JP', 2648: 'FUN75', 2845: 'M2 V5 HE', 2819: 'M1 V5 HE', 3269: 'Shine68', 3270: 'Shine68', 3429: 'FUN68 ISO', 3463: 'Verve68', 3460: 'Verve68T', 4088: 'FUN87 HE', 4158: 'M1 V5 TMR ISO', 4211: 'M1 V5 TMR ISO', 4212: 'M1 V5 TMR', 2739: 'MG108B', 3245: 'MG108B', 3147: 'FUN68', 4397: 'M1 V5 ISO'}.items(): N[str(i)] = f'{n}|MonsGeek'

# tudo o que o hub mostra ou esconde em cada modelo: tools/monsgeek-hub.json (números: c782 = 2782, d = 3000, e = 4000)
H = json.loads((raiz / 'tools/monsgeek-hub.json').read_text())
num = lambda x: str({'c': 2000, 'd': 3000, 'e': 4000}[x[0]] + int(x[1:]) if x[0] in 'cde' else int(x))
conj = lambda s: {num(x) for x in s.split()}
por = lambda d: {i: k for k, v in d.items() for i in conj(v)}
faixas = lambda s: {k for a in s.split(',') for k in range(int(a.split('-')[0]), int(a.split('-')[-1]) + 1)}
N.update(H['nomes'])

# desenhos do qmk.top que não batem com o mapa de fábrica do próprio modelo (conferidos no hub, tecla por tecla)
for i in ('790', '969', '1308'): L['m'].pop(i, None); L['s'].pop(i, None)
def refaz(i, f):
    b = L['d'][L['m'][i]]
    d = [x for k in range(0, len(b), 5) for x in f(b[k:k + 5])]
    if d not in L['d']: L['d'].append(d)
    L['m'][i] = L['d'].index(d)
if 89 in L['d'][L['m']['2638']][::5]: refaz('2638', lambda k: [{17: 10, 23: 16}.get(k[0], k[0] - 1), *k[1:]])
if 0 in L['d'][L['m']['2356']][::5]: refaz('2356', lambda k: [] if k[0] % 6 == 0 else [k[0], k[1], k[2] - 20, *k[3:]])

# desenhos tirados de um modelo com a mesma disposição; só ficam os lugares que o mapa de fábrica do novo tem
for l in H['iguais']:
    quem, *troca = l.split(); ids, base = quem.split('<'); troca = dict(map(int, x.split('>')) for x in troca); b = L['d'][L['m'][base]]; troca = {a: n for a, n in troca.items() if a in b[::5]}
    for i in ids.split(','):
        tem, saem = faixas(H['mapa'][i]), []; d = []
        for k in range(0, len(b), 5):
            n = troca.get(b[k], b[k])
            if n in tem and (b[k] in troca or n not in troca.values()): d += [n, *b[k + 1:k + 5]]
            else: saem.append(n)
        lug = d[::5]; assert len(set(lug)) == len(lug), (i, 'lugar repetido'); falta = sorted(tem - set(lug))
        if d not in L['d']: L['d'].append(d)
        L['m'][i] = L['d'].index(d); L['s'].pop(i, None)
        if falta: L['s'][i] = falta
        print(i, '<', base, len(lug), 'teclas; fora:', saem, 'sem desenho:', falta)
def f75(botoes, f, lado): return [(0, '%d@721:17x52K %d@738:18x52K %d@756:17x52K' % botoes), (10, f), (65, '1-73 79:90 %d@727' % lado), (111, '2:66 8-74 80:64 86@727'), (157, '3:72 9-69 81:104 87@727'), (203, '4:93 16-70@100 76:99 88@727'), (211, '82@673'), (249, '5:48 17:48 23:48 41:312 59-71@481'), (257, '77-89@627')]
for ids, g in (((1933, 983), f75((94, 6, 95), '0@1 12-30@58 36-54@256 60-78@454 84@649', 85)), ((1419,), f75((29, 84, 35), '0@1 6-24@58 30-48@256 54-72@454 78@649', 85))):
    l = [x for k in lq.medir(*ler(g)) for x in k]; L['d'].append(l) if l not in L['d'] else None
    for i in ids: L['m'][str(i)] = L['d'].index(l); L['s'][str(i)] = sorted(faixas(H['mapa'][str(i)]) - set(l[::5]))

# fichas (v3ficha em telav3.js): p perfis, f camadas Fn no Windows, e efeitos, l luz lateral, r repouso [mín, máx] em min, sw switches, n nomes, x sem troca de switch, d cores 7/8, db debounce, w WASD, h polling
F['switches'] |= {'63': 'Xingyao', '72': 'Chiyao', '118': 'Hakutaku', '124': 'Prism'}
F['hz8'] = H['hz8'].split()
P, FN, LZ, LD, SL, SW, TR, ES, DZ = (por(H[k]) for k in ('p', 'fn', 'L', 'S', 'sl', 'sw', 'tr', 'es', 'dz'))
SEM, SD, DB, WA, HI = (conj(H[k]) for k in ('semTroca', 'semDriver', 'db', 'wasd', 'hzIds'))
numero = lambda x: float(x) if x else None
for i in sorted(conj(H['todos']), key=int):
    f = {'hub': 1, 's': 1, 'm': 1, 'p': int(P.get(i, 4)), 'f': FN.get(i, '11'), 'e': LZ.get(i, 'O')}
    if i in LD: f['l'] = LD[i]
    if i in SL: f['r'] = [[int(y) for y in x.split('-')] if x != '0' else 0 for x in SL[i].split()]
    if i in SEM: f['x'] = 1
    elif i in SW: f['sw'] = [int(x) for x in SW[i].split()]
    n = dict(re.match(r'(\d+)(.+)', x).groups() for x in ES[i].split('|')) if i in ES else {}
    if 25 in f.get('sw', []) and '25' not in n: n['25'] = 'Glare'
    if n: f['n'] = n
    if i not in SD: f['d'] = [int(x) for x in DZ.get(i, '8/7').split('/')]
    for k, c in (('db', DB), ('w', WA), ('h', HI)):
        if i in c: f[k] = 1
    for x in TR.get(i, '').split(): f[x[0]] = [numero(y) for y in (x[1:].split('/')[-3:])]
    F['fichas'][i] = f
for f, d in (('v3layouts.json', L), ('v3fichas.json', F), ('v3nomes.json', N)):
    velho = (src / f).read_text(); ascii_ = '\\u' in velho
    (src / f).write_text(json.dumps(d, ensure_ascii=ascii_, separators=(',', ':')) + ('\n' if velho.endswith('\n') else ''))
print('ok', len(L['m']), 'desenhos por modelo;', len(F['fichas']), 'fichas')
