"""Toques fantasmas, resposta e precisao: python3 fantasma.py saida.bin [outros.bin]. Compara com o oficial: mudancas sozinhas com picos de 1 a 3 leituras, atraso e erro"""
import sys,multiprocessing as mp
A_=sys.argv[1:];sys.argv=['x',A_[0]]
from sensor import *
sys.argv=['x',*A_]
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
            v[k]=x+g.gauss(0,sig)+(pico*sg[k] if R[k] else 0);R[k]=max(0,R[k]-1)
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
    b=B[n];r=[n]
    r.append('SOLTA morta 0, tudo 0,01: '+' '.join('%s=%d'%(q,picos(b,0x20,10,10,1.5,p,d,0)) for q,p,d in(('ruido',0,0),('p15',15,1),('p40',40,1),('p200',200,1),('p800',800,1),('40x2',40,2),('200x2',200,2),('200x3',200,3))))
    r.append('SOLTA ruido 6: %d'%picos(b,0x20,10,10,6,0,0,0))
    r.append('SEGURA em 1,5: '+' '.join('%s=%d'%(q,picos(b,0x20,10,10,sg,p,d,1500)) for q,sg,p,d in(('ruido1,5',1.5,0,0),('ruido3',3,0,0),('ruido6',6,0,0),('p15',1.5,15,1),('p40',1.5,40,1),('p200',1.5,200,1),('40x2',1.5,40,2))))
    r.append('EM CIMA do ponto 1,2 sem RT: '+' '.join('r%s=%d'%(sg,picos(b,0,1201,100,sg,0,0,1200)) for sg in(1.5,3,6)))
    r.append('RESPOSTA leituras (aciona, RT solta, a mais adiantada): '+' '.join('v%d/at%d/rt%d=%.1f,%.1f,%d'%(v,a,q,*resposta(b,v,a,q,1.5)) for v,a,q in((40,10,10),(150,10,10),(400,10,10),(40,1200,100),(150,1200,100),(400,1200,100))))
    r.append('ERRO um r1,5: '+' '.join('v%d=%.0f'%(v,erro(b,v,1.5)) for v in(5,20,60,150,400))+' | r3: '+' '.join('v%d=%.0f'%(v,erro(b,v,3)) for v in(20,150)))
    r.append('TREME um em 1,5mm: '+' '.join('r%s=%d'%(q,treme(b,1500,q)) for q in(.7,1.5,3,6)))
    return '\n   '.join(r)
if __name__=='__main__':
    with mp.Pool(4) as p:
        for x in p.imap(um,list(B)):print(x,flush=True)
