"""python3 -B testar_pares.py v17.bin [eventos]   SOCD, RS e leitura dos sensores da v17 no simulador (uns 4 minutos). Qualquer FALHA = nao gravar. Com a v16 no lugar, tem de falhar."""
import sys,os,random,struct
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); sys.dont_write_bytecode=True; sys.path[:0]=[S+'/arm',S+'/mk60-2.0.9.0']
import mapa; from simulador import *
V=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 600; E=dict(mapa.E); E['cmds']={**E['cmds'],'0402':0x80192f8}
FL=bytearray(b'\xff'*TAM_AREA); FL[0x8000:0x8008]=struct.pack('<2I',0x20250508,0x20260402)
A,D,C=(3,1),(3,3),(2,4); NO={A:4,D:7}; H=lambda *x:struct.pack('<%dH'%len(x),*x); NOME=['ultima','primeira','segunda','nenhuma']; ruim=0
def ok(n,a,b=True):
    global ruim; ruim+=a!=b; print('ok   ' if a==b else 'FALHA',n,'->',str(a)[:200],'' if a==b else f'esperado {b}',flush=True)
def base(teclas=NO,rt=None):
    t=Teclado(V,E,teclas,flash=bytes(FL)); t.c=0
    for k in teclas if rt else (): t.w(E['RX'],bytes([4,2,*k,rt])+H(1000,900,500,100,100,0,0)+bytes(40)); t.call(0x80192f8) # Rapid Trigger 1 ou 2
    return t
def par(t,m=0,tipo=6,fundo=0): # grava pelo comando de verdade, nas duas teclas
    for x,y in((A,D),(D,A)):
        q=m if x==A or m not in(1,2) else 3-m; r=t.cmd(6,2,*x,tipo,*(bytes(y)+H(NO[x],NO[y],0)+bytes([q if tipo==6 else 0,0xa6 if fundo else 0])).ljust(16,b'\0')); assert r[4]==tipo,r[:8]
    t.saida=[]; t.cru=[]
def P(t,n=1): # n varreduras; 8 por milissegundo
    for _ in range(n):
        t.c+=1; t.t+=t.c%8==0; t.call(E['laco'])
rep=lambda t:set(t.pc[1]); curso=lambda t,k:struct.unpack('<H',t.m(t.K(k)+0x1a,2))[0]
def certo(m,ordem): return {NO[k] for k in ordem} if len(ordem)<2 else [{NO[ordem[-1]]},{4},{7},set()][m]
# 1) o defeito de fabrica: a segunda tecla 1 ou 2 varreduras depois da primeira
e=[]
for rt in(None,1,2):
    for m in range(4):
        for a,b in((A,D),(D,A)):
            for g in(1,2): t=base(rt=rt); par(t,m); t.ap(a); P(t,g); t.ap(b); P(t,60); e+=[(rt,NOME[m],a,g,rep(t))] if rep(t)!=certo(m,[a,b]) else []
ok('SOCD, segunda tecla logo depois da primeira: 48 casos, errados',e,[])
# 2) sorteio, com e sem uma terceira tecla no meio
for m in range(4):
    e=0; pior=0; preso=[]
    for rt in(None,1,2):
        for outra in(0,1):
            random.seed(7*m+outra+(rt or 0)*31); t=base({**NO,C:8},rt); par(t,m); od=[]; c=0
            for _ in range(N):
                ev=random.sample([A,D],random.choice([1,1,2])); g=0
                for j,k in enumerate(ev):
                    if j: g=random.choice([0,1,1,2,3,6]); P(t,g)
                    if outra and random.random()<.3: (t.so if c else t.ap)(C); c^=1
                    if k in od: t.so(k); od.remove(k)
                    else: t.ap(k); od.append(k)
                l=0
                for z in range(16):
                    P(t); r=rep(t)&{4,7}; b=r==certo(m,od) or (m==0 and g==0 and len(ev)==len(od)==2 and len(r)==1); l=(l or z+1) if b else 0 # juntas na mesma varredura: vale qualquer uma
                e+=not l; pior=max(pior,l)
            t.so(A,D,C); P(t,60); preso+=rep(t)
    ok(f'SOCD {NOME[m]}: {N*6} eventos sorteados, (errados, varreduras ate o certo, presas)',(e,pior,preso),(0,1,[]))
# 3) opcao do fundo e RS
def leva(t,k,v): t.sensor(k,v); P(t,60)
t=base(); par(t,0,6,1); t.ap(A); P(t,60); t.ap(D); P(t,60); leva(t,A,9400); leva(t,D,9400); ok('SOCD com a opcao do fundo: as duas no fundo valem',rep(t),{4,7}); t.so(A); P(t,60); t.so(D); P(t,60); ok('   e soltam',rep(t),set())
def solta_em(tipo):
    t=base()
    if tipo: par(t,0,tipo)
    leva(t,A,9400); assert rep(t)=={4}
    for v in range(9400,20001,50):
        t.sensor(A,v); P(t,3)
        if not rep(t): return curso(t,A)
ok('RS sozinha solta no mesmo ponto de uma tecla comum',solta_em(7),solta_em(0))
t=base(); par(t,0,7); leva(t,A,13500); leva(t,D,12500); r=[rep(t)]; leva(t,A,11500); r.append(rep(t)); ok('RS: vale a mais funda, e troca quando a outra passa',r,[{7},{4}]); leva(t,D,9400); leva(t,A,9400); ok('RS: as duas no fundo valem',rep(t),{4,7})
# 4) leitura dos sensores: teclas a 1 varredura de distancia saem na ordem em que desceram
t=base(None); ks=[k for k in sorted(t.idx) if 1<=k[0]<=4 and 1<=k[1]<=10 and 4<=struct.unpack('<H',t.m(t.M(k),2))[0]<=0x38]; cod={k:t.m(t.M(k),1)[0] for k in ks}; random.seed(1); e=0
for _ in range(100):
    c=random.sample(ks,5); t.saida=[]
    for k in c: t.ap(k); P(t)
    P(t,20); v=[]
    for _,q,b in t.saida: v+=[x for x in b[2:8] if x and x not in v]
    e+=v!=[cod[k] for k in c]; t.so(*c); P(t,40); e+=bool(rep(t))
ok('5 teclas em sequencia rapida: 100 vezes, fora de ordem ou presas',e,0)
print('RESULTADO','TUDO CERTO' if not ruim else f'{ruim} FALHA(S)')
