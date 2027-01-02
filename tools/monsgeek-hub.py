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

# fichas: curso até 3,3 mm e Rapid Trigger até 2 mm são o padrão do hub; só quem foge disso tem linha própria em TETO
F['switches'] |= {'63': 'Xingyao', '72': 'Chiyao', '118': 'Hakutaku', '124': 'Prism'}
GERAL, NOVA = [0, 1, 2, 3, 4, 5], [25, 31, 1, 2, 3, 4, 5]
SW = {2304: GERAL, 2305: GERAL, 2306: GERAL, 2381: GERAL, 2299: GERAL, 2387: GERAL, 2464: GERAL, 3906: GERAL, 2307: GERAL + [7], 2352: GERAL + [7], 2247: GERAL + [7],
      2600: NOVA, 4294: NOVA, 2785: NOVA, 2811: NOVA, 3091: NOVA, 3722: NOVA, 4180: [25, 1, 2, 3, 4, 5], 4372: [25, 1, 2, 3, 4, 5], 3853: [95, 24, 63, 72, 102, 7],
      2648: [24, 25, 31, 2, 3, 4, 5], 2819: [24, 31, 25, 1, 2, 3, 4, 5], 2949: [24, 31, 63, 1, 2, 3, 4, 5, 7], 4158: [24, 31, 63, 1, 2, 3, 4, 5, 7], 4211: [24, 31, 63, 1, 2, 3, 4, 5, 7], 4212: [24, 31, 63, 1, 2, 3, 4, 5, 7],
      2679: [0, 24, 25, 1, 2, 3, 4, 5, 7], 2536: [24, 0, 1, 2, 3, 4, 5, 7], 3429: [63, 24, 1, 2, 3, 4, 5], 4088: [124, 102, 131, 95, 118],
      **{i: [63, 1, 2, 3, 4, 5] for i in (3269, 3270, 3463, 3460, 2721, 3099)}, 3299: None, 2585: None, 2601: None, 2874: None, 2845: None}
LATERAL = {2845, 3269, 3270, 3463, 3460, 2721, 3099}
TETO = {3853: dict(c=[.1, 3.4, .005]), 2811: dict(c=[.1, 3.3, .005]), 4088: dict(c=[.1, 3.3, .005], a=[.005, 2, .005]), 3299: dict(c=[.1, 3.4, .01], a=[.01, 2.5, .01])}
for i, sw in SW.items():
    nomes = {'25': 'Glare'} if sw and 25 in sw else {}
    if sw and 0 in sw: nomes['0'] = 'Glare'
    if i in (2721, 3099): nomes['0'] = 'Xingyao'
    if i == 2679: nomes['25'] = 'Xingyao'
    if i == 3853: nomes['72'] = 'Chiyao'
    F['fichas'][str(i)] = {'p': 4, 'm': 1, 's': 1, **({'l': 1} if i in LATERAL else {}), **({'sw': sw} if sw else {}), 'c': [.1, 3.3, .01], 'a': [.01, 2, .01], 'z': [0, 1, .01], **TETO.get(i, {}), **({'n': nomes} if nomes else {})}
for f, d in (('v3layouts.json', L), ('v3fichas.json', F), ('v3nomes.json', N)):
    velho = (src / f).read_text(); ascii_ = '\\u' in velho
    (src / f).write_text(json.dumps(d, ensure_ascii=ascii_, separators=(',', ':')) + ('\n' if velho.endswith('\n') else ''))
print('ok', len(L['m']), 'desenhos por modelo;', len(F['fichas']), 'fichas')
