# sorteio longo com tudo ligado: camadas, pares, tap/hold, sticky, Fn de fabrica, perfil e conexao trocando. No fim, nada pode sobrar
from lab import *
import collections,sys
Lab.semradio=True
def roda(no,sem,ev=500):
    r=random.Random(sem);p=P(no);fn=65 if p.m=='2307' else 71
    C=['0a010000','0a010100','0a010101','0a010102','0a010200','0a010201','0a010202','00001400','0000e100','0000e000','00001a00','00001b00','00e12600','03009201','0a0b0000']+(['08000401','08000400'] if sem%3==0 else [])
    ks=r.sample(range(84),16)
    def poe(pf):
        if pf:p.man(4,pf,v=60)
        for k in ks:
            for l in range(3):p.put(k,r.choice(C),l)
            for f in(0,1):
                if r.random()<.5:p.fnm(f,k,r.choice(C))
            m=r.choice([0,0,0,3,3,3,2]);p.modo(k,m|(0x80 if r.random()<.4 else 0),20)
            for off in(0x276,0x372):p.w(p.A.TECLAS+off+k*2,struct.pack('<H',25))
        for a,b in((0,1),(2,3)):
            a,b=sorted((ks[a],ks[b]))
            for k in(a,b):p.modo(k,7|(0x80 if r.random()<.5 else 0))
            p.par(a,b);p.d7(6,pf,a,0,0,d=bytes([1,b,r.randrange(5),r.randrange(2),5,0]))
        for k in ks:
            if p.b(p.A.TECLAS+k)&7==3 and r.random()<.8:p.d7(6,pf,k,0,0,d=bytes([2,r.randrange(4),*struct.pack('<HH',r.choice([50,120,200]),r.choice([50,150]))]))
        p.d7(6,pf,126,0,1,d=bytes([r.choice([0,3,0x22,255]),0,*struct.pack('<H',r.choice([100,800]))]))
    poe(0);p.pega();hist=[]
    for i in range(ev):
        k=r.choice(ks);q=r.random()
        if q<.03:p.man(4,r.randrange(2),v=60);[p.modo(z,r.choice([0,3,7])) for z in ks[:3] if 0]
        elif q<.06 and p.m=='2307' and sem%2:p.w(0x2000849c+0x1c,1);p.roda(1);p.w(0x2000849c+0x1c,0)
        elif q<.10:(p.so if p.dp.get(fn) else p.ap)(fn,1)
        elif q<.3:p.dp[k]=r.randint(0,320);p.roda(r.choice([0,1,3]))
        else:(p.so if p.dp.get(k) else p.ap)(k,r.choice([0,1,1,2,5,30,60]))
        hist+=p.pega()
    for k in ks+[fn]:p.so(k,1)
    p.roda(400);hist+=p.pega()
    pres=[(k,l) for l in range(4) for k in range(84) if p.b(p.A.BAIXO+0x15*l+k//6)>>k%6&1]
    n=p.man(0xd7,0,v=4);E=p.m_(0x20014000,11);f=p.m_(p.A.FILA+0x34,8)
    c=collections.Counter()
    for x,s in hist:c[x]+=1 if s else -1
    rel=p.m_(p.A.FN+4,1)[0] # teclas na lista do relatorio
    ok=not pres and n[11]==0 and not p.b(p.A.FN)&2 and E[0]==0 and E[5-1]==0 and E[6]==0 and E[7]==0 and f==bytes(8) and rel==0
    return ok,pres,n[8:13].hex(),E.hex(),f.hex(),rel,len(hist)
for no in quais('pro_v3','ultra_v3'):
    R=[roda(no,s) for s in range(int(sys.argv[1]) if len(sys.argv)>1 else 40)];print(no,'sorteios',len(R),'sem nada preso',sum(x[0] for x in R),'funcoes disparadas',sum(x[-1] for x in R));[print('  ',i,x) for i,x in enumerate(R) if not x[0]][:6]
