"""Picos com forma: python3 fantasma2.py saida.bin [outros.bin]. Sobe, cai, triangulo e sorteio, de 2 e 3 leituras. So a rajada que sobe por 3 leituras seguidas passa (igual ao inicio de um toque)"""
import sys,multiprocessing as mp
A_=sys.argv[1:];sys.argv=['x',A_[0]]
from sensor import *
sys.argv=['x',*A_]
FORMA=None
KS=[l*21+c for l,c in MP_];B={'oficial':OF,**{a:open(a,'rb').read() for a in A_}}
def prep(b,modo,at,rt,sig,g,morta=200):
    s=Se(b,modo,at=at,rt=rt)
    for a in(0xbd6,0xcd2):s.w(U+a,struct.pack('<126H',*[morta]*126))
    for _ in range(600):s.passo({k:2500+g.gauss(0,sig) for k in KS})
    return s
def picos(b,modo,at,rt,sig,pico,dur,y,n=900,morta=0):
    g=random.Random(4);s=prep(b,modo,at,rt,sig,g,morta);z=0
    while z<y:z+=15;s.passo({k:inv(z,2500,1000)+g.gauss(0,sig) for k in KS})
    x=inv(y,2500,1000)if y else 2500;[s.passo({k:x+g.gauss(0,sig) for k in KS}) for _ in range(150)]
    a={k:s.bit(k)&1 for k in KS};f=0;R={k:0 for k in KS};sg={}
    for t in range(n):
        v={}
        for k in KS:
            if pico and not R[k] and g.random()<.004:R[k]=dur;sg[k]=g.choice((-1,1)) if y else -1
            v[k]=x+g.gauss(0,sig)+((pico*sg[k] if not FORMA else FORMA(k,dur-R[k],pico,g)*sg[k]) if R[k] else 0);R[k]=max(0,R[k]-1)
        s.passo(v)
        for k in KS:q=s.bit(k)&1;f+=q!=a[k];a[k]=q
    return f
def resposta(b,v,at,rt,sig,modo=0x20):
    """leituras de atraso para acionar e para o RT soltar, contra a tecla de verdade"""
    g=random.Random(8);s=prep(b,modo,at,rt,sig,g,0);y=0;t=0;on={};d=v*1000/8000;ta=None
    while y<2500:
        y+=d;t+=1;s.passo({k:inv(y,2500,1000)+g.gauss(0,sig) for k in KS})
        if ta is None and y>=at:ta=t
        for k in KS:
            if s.bit(k)&1:on.setdefault(k,t)
    t=0;off={};tr=None;pk=y
    while y>300:
        y-=d;t+=1;s.passo({k:inv(y,2500,1000)+g.gauss(0,sig) for k in KS})
        if tr is None and pk-y>=rt:tr=t
        for k in KS:
            if not s.bit(k)&1:off.setdefault(k,t)
    return sum(on.values())/len(on)-ta,sum(off.values())/max(1,len(off))-tr,min(on.values())-ta
def erro(b,v,sig):
    g=random.Random(7);s=prep(b,0,1200,100,sig,g);y=0;e=[]
    while y<3200:
        s.passo({k:inv(y,2500,1000)+g.gauss(0,sig) for k in KS})
        if y>100:e+=[abs(s.curso(k)-y) for k in KS]
        y+=v*1000/8000
    return sum(e)/len(e)
def treme(b,y,sig):
    g=random.Random(7);s=prep(b,0,1200,100,sig,g);x=inv(y,2500,1000);[s.passo({k:x+g.gauss(0,sig) for k in KS}) for _ in range(300)];o={k:[] for k in KS}
    for _ in range(500):
        s.passo({k:x+g.gauss(0,sig) for k in KS})
        for k in KS:o[k].append(s.curso(k))
    return max(max(c)-min(c) for c in o.values())
def um(n):
    global FORMA
    b=B[n];r=[n]
    F={'sobe 1,2':lambda k,i,p,g:p*(i+1)/2,'cai 2,1':lambda k,i,p,g:p*(2-i)/2,'sorteio x2':lambda k,i,p,g:p*g.random(),'triangulo 1,2,1':lambda k,i,p,g:p*(1,2,1)[i]/2,'sorteio x3':lambda k,i,p,g:p*g.random(),'sobe 1,2,3':lambda k,i,p,g:p*(i+1)/3}
    for nome,f in F.items():
        FORMA=f;d=3 if nome[-1]=='3' or '1,2,1' in nome else 2
        r.append(nome+': '+' '.join('%d=%d'%(p,picos(b,0x20,at,rt,1.5,p,d,0,morta=m)) for p in(40,200) for at,rt,m in((10,10,0),(300,100,100))))
    FORMA=None
    r.append('de sempre: '+' '.join('%s=%d'%(q,picos(b,0x20,10,10,sg,p,d,0)) for q,sg,p,d in(('ruido',1.5,0,0),('ruido6',6,0,0),('p40',1.5,40,1),('p200',1.5,200,1),('p800',1.5,800,1),('40x2',1.5,40,2),('200x2',1.5,200,2),('200x3',1.5,200,3))))
    r.append('RESPOSTA '+' '.join('v%d/at%d=%.1f,%.1f,%d'%(v,a,*resposta(b,v,a,q,1.5)) for v,a,q in((40,300,100),(150,300,100),(400,300,100),(1130,300,100),(1130,100,100),(1130,1200,100))))
    return '\n   '.join(r)
if __name__=='__main__':
    with mp.Pool(4) as p:
        for x in p.imap(um,list(B)):print(x,flush=True)
