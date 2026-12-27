"""Provas do sensor: python3 sensor2.py saida.bin [sem_atalho.bin]"""
import sys;AQ=sys.argv[1:];sys.argv=["x",AQ[0]]
from sensor import *
import sensor
F=0
def ok(n,a,b=True):
    global F;F+=a!=b;print('ok   ' if a==b else 'FALHA',n,'' if a==b else str((a,b))[:300],flush=True)
KS=[l*21+c for l,c in MP_];N=open(AQ[0],'rb').read()
def viagem(g,n,sig):
    """trajetorias sorteadas, uma por tecla, em micrometros"""
    y={k:0. for k in KS};al={k:0. for k in KS};v={k:0. for k in KS}
    for _ in range(n):
        for k in KS:
            if g.random()<.01:al[k]=g.choice((0,0,0,300,900,1300,2000,3000,3400,3600));v[k]=g.choice((2,6,15,50,400))
            d=al[k]-y[k];y[k]+=max(-v[k],min(v[k],d))
        yield {k:inv(min(y[k],3400),2500,1000)-(8 if y[k]>3400 else 0)+g.gauss(0,sig) for k in KS}
if len(AQ)>1:
    Z=open(AQ[1],'rb').read();dif=[]
    for modo in(0,0x10,0x20):
        for sig in(.7,3):
            a,b=Se(N,modo),Se(Z,modo);n=0
            for t,x in enumerate(viagem(random.Random(modo+int(sig)),2500,sig)):
                if t%250==0:
                    for q in(a,b):q.w32(q.gp-0x6cc,1)   # ajuste periodico do repouso
                a.passo(x);b.passo(x)
                e=[(k,a.bit(k),b.bit(k),a.curso(k),b.curso(k)) for k in KS if a.bit(k)!=b.bit(k) or a.curso(k)!=b.curso(k)]
                n+=bool(e)
                if e and len(dif)<4:dif.append((modo,sig,t,e[:3]))
            for nome,en,ta in(('repouso',U+0x8de,252),('fundo',U+0x7e2,252),('ruido',U,252),('filtrada',U+0xfc,252),('modos',0x20004a04,126)):
                if a.r(en,ta)!=b.r(en,ta):dif.append((modo,sig,nome))
    ok('atalho do repouso = conta completa (modos geral, proprio e RT, 15000 leituras)',dif,[])
# nada fica preso: depois de voltar ao repouso, tudo solto; e aperta de novo no ponto certo
for modo in(0,0x20):
    for sig in(.7,3,6):
        g=random.Random(5);s=Se(N,modo)
        for x in viagem(g,1500,sig):s.passo(x)
        for _ in range(600):s.passo({k:2500+g.gauss(0,sig) for k in KS})
        p=[k for k in KS if s.bit(k)&1 or s.curso(k)>100]
        y=0;on={}
        while y<2000:
            y+=5;s.passo({k:inv(y,2500,1000)+g.gauss(0,sig) for k in KS})
            for k in KS:
                if s.bit(k)&1:on.setdefault(k,y)
        ok(f'modo {modo:#x} ruido {sig}: nada preso, e aciona perto de 1200 ({min(on.values())} a {max(on.values())})',(p,len(on)==len(KS),1200-60<=min(on.values()) and max(on.values())<=1200+60),([],True,True))
# deriva: o repouso anda devagar para os dois lados; nenhuma tecla aciona e o repouso acompanha, como no oficial
for nome,b in(('oficial',OF),('nosso',N)):
    for lado in(1,-1):
        g=random.Random(3);s=Se(b);fal=0
        for t in range(6000):
            if t%25==0:s.w32(s.gp-0x6cc,1)
            r=2500+lado*t*.02;s.passo({k:r+g.gauss(0,1.5) for k in KS});fal+=sum(s.bit(k)&1 for k in KS)
        q=[struct.unpack('<H',s.r(U+0x8de+2*k,2))[0]-r for k in KS];print('   deriva %s %+d contagens: repouso ficou de %.0f a %.0f do real; acionou %d'%(nome,lado*120,min(q),max(q),fal))
        if nome=='nosso':ok('deriva sem acionar',fal,0)
# calibracao: comeca, aperta, solta, fundo novo igual ao do oficial
r=[]
for b in(OF,N):
    g=random.Random(9);s=Se(b);s.w(s.gp-0x748,[1]);s.w(U+0x7e2,struct.pack('<126H',*[2400]*126))
    for y in [0]*200+list(range(0,3400,12))+[3400]*400+list(range(3400,0,-12))+[0]*200:s.passo({k:inv(y,2500,1000)+g.gauss(0,1.5) for k in KS})
    r.append(struct.unpack('<126H',s.r(U+0x7e2,252)))
d=[r[1][k]-r[0][k] for k in KS];ok(f'calibracao: fundo a no maximo 3 contagens do oficial ({min(d)} a {max(d)}; real 1000, nosso {min(r[1][k] for k in KS)} a {max(r[1][k] for k in KS)})',max(map(abs,d))<=3)
# curva escolhida
def conta(m,c,p):
    a=c/65536;return m*(1-math.sqrt(a/(a+p)))/(1-math.sqrt(a/(a+1)))
pior=0
for m,c in((3400,19000),(2700,8192),(4050,28672),(3300,16968),(3400,17536)):
    s=Se(N);s.manda(pac(60,[1,18,m&255,m>>8,c&255,c>>8]))
    for l,k in((1,KS[0]),):pass
    s.w(U+0x11dc,struct.pack('<126H',*[3 if k in KS[::2] else 0 for k in range(126)]))
    for q in range(0,1501,50):
        for _ in range(60):s.passo({k:2500-q for k in KS})
        e=max(abs(s.curso(k)-conta(m,c,(q+3)/1503)) for k in KS[::2]);e2=max(abs(s.curso(k)-ideal(2500-q,2503,1000,0)) for k in KS[1::2])
        if q>=50:pior=max(pior,e,e2)
ok(f'curva escolhida segue a conta da v2, e as outras teclas ficam na de fabrica (pior erro {pior:.1f} um)',pior<12)
s.manda(pac(60,[1,18,0,0,0,0]))
for _ in range(60):s.passo({k:1750 for k in KS})
ok('tirar a escolha volta a curva 3',abs(s.curso(KS[0])-ideal(1750,2500,1000,3))<6)
s.manda(pac(60,[1,18,*struct.pack('<HH',2700,8192)]));q=Tec(N,flash=s.r(0x8020000,0x1a000));from luz import L
print('FALHAS',F)
