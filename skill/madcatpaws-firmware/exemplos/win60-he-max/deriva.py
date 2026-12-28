"""Repouso ao longo do tempo com o teclado parado: OFICIAL=... python3 deriva.py a.bin ...   A cada 5 s o firmware ajusta o repouso (gp-0x6cc = 1 numa leitura)."""
import sys;AQ=sys.argv[1:];sys.argv=['x',AQ[0]]
from sensor import *
KS=[l*21+c for l,c in MP_];REP=U+0x8de
def custo(s):i=(u32*6)();X.info(s.c,i);return i[4]|i[5]<<32
def roda(b,sig,desvio=0,ticks=24):
    g=random.Random(3);s=Se(b);p=lambda:s.passo({k:2500+desvio+g.gauss(0,sig) for k in KS});o=[]
    for k in KS[::3]:
        for _ in range(40):s.passo({**{q:2500 for q in KS},k:1200})
    for _ in range(300):p()
    for t in range(ticks+1):
        a=custo(s);
        for _ in range(40):p()
        c=(custo(s)-a)//40;r=[struct.unpack('<H',s.r(REP+2*k,2))[0]-2500-desvio for k in KS];tq=max(s.curso(k) for k in KS)
        if t in(0,2,4,6,8,12,24):o.append(f'{t*5}s: {min(r)}..{max(r)} {c}i'+(f' CURSO {tq}' if tq else ''))
        s.w32(s.gp-0x6cc,1);p();s.w32(s.gp-0x6cc,0)
        for _ in range(60):p()
    return ' | '.join(o)
for sig in(0.7,1.5,3):
    for d in(0,-20,20):
        for n,b in [('oficial',OF)]+[(a.split('/')[-1],open(a,'rb').read()) for a in AQ]:print(f'ruido {sig} desvio {d:4} {n:12}',roda(b,sig,d),flush=True)
