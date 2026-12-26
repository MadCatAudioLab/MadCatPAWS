"""Banco de teste do sensor: python3 sensor.py a.bin b.bin ... Roda a rotina de leitura do firmware (0x133de) com ruido simulado."""
import sys,random,math,statistics as st,glob;ARQ=sys.argv[1:];sys.argv=['x',ARQ[-1]]
from testar import *
U=0x20002ec8;RAW=0x200041a0;CRU=0x20007400
MP_=[(l,c) for l in range(1,6) for c in range(14) if struct.unpack('<H',OF[0x49a0-0x4000+2*(l*21+c):][:2])[0]]
class Se(Tec):
    def __init__(s,b,modo=0,rep=2500,fun=1000,at=1200,rt=100,mortas=(0,0)):
        super().__init__(b);s.rep=rep;s.fun=fun;s.b=b
        h=lambda a,v:s.w(a,struct.pack('<126H',*[v]*126))
        s.w(RAW,b'\xff'*252)
        for a,v in((U+0x8de,rep),(U+0x7e2,fun),(U+0xfc,rep*8),(U,rep*8),(U+0x1fa,at),(U+0x5ea,rt),(U+0x6e6,rt),(U+0x4ee,0),(U+0x3f2+0,2000)):h(a,v)
        for l,c in MP_:s.w(0x20004a04+l*21+c,[modo])
        s.w(CRU,bytes(126));s.K=MP_;s.w32(s.gp-0x6cc,0);s.w(s.gp-0x748,[0])
    def passo(s,v): # v: {k:leitura}
        for k,x in v.items():s.w(RAW+2*k,struct.pack('<H',max(0,min(4095,int(x)))))
        s.chama(0x133de,RAW,0x2000441c,500,0x4dc4)
    def curso(s,k):return struct.unpack('<H',s.r(0x20003c9a+2*k,2))[0]
    def bit(s,k):return s.r(CRU+k,1)[0]
CUR=[struct.unpack('<1024H',OF[0xdc4+2048*i:][:2048]) for i in range(4)]
def ideal(x,rep,fun,c=0):
    f=(rep-x)*1024/(rep-fun);f=max(0,min(1023,f));i=int(f);j=min(1023,i+1);return CUR[c][i]+(CUR[c][j]-CUR[c][i])*(f-i)
def inv(um,rep,fun,c=0):
    lo,hi=fun,rep
    for _ in range(40):
        m=(lo+hi)/2
        if ideal(m,rep,fun,c)>um:lo=m
        else:hi=m
    return (lo+hi)/2
if __name__=='__main__':
    B={a.split('/')[-1]:open(a,'rb').read() for a in ARQ};B={'oficial':OF,**B}
    KS=[l*21+c for l,c in MP_];HZ=8000
    print('switch: curso maximo',CUR[0][-1])
    for sig in(0.7,1.5,3,6):
        for n,b in B.items():
            g=random.Random(7);r=[]
            # 1. parado: tremor no repouso e no meio do curso, depois de assentar
            s=Se(b);x0={k:inv(1500 if i%2 else 0,2500,1000) for i,k in enumerate(KS)}
            for _ in range(700):s.passo({k:x0[k]+g.gauss(0,sig) for k in KS})
            o={k:[] for k in KS}
            for _ in range(300):
                s.passo({k:x0[k]+g.gauss(0,sig) for k in KS})
                for k in KS:o[k].append(s.curso(k))
            m=[max(o[k])-min(o[k]) for i,k in enumerate(KS) if i%2];r.append('tremor no meio %3d'%max(m));r.append('no repouso %3d'%max(max(o[k]) for i,k in enumerate(KS) if not i%2))
            # 2. movimento a varias velocidades: erro contra o ideal
            er=[]
            for v in(20,60,150,400): # mm/s
                s=Se(b);
                for _ in range(600):s.passo({k:2500+g.gauss(0,sig) for k in KS})
                y=0
                while y<3200:
                    x=inv(y,2500,1000);s.passo({k:x+g.gauss(0,sig) for k in KS});e=[abs(s.curso(k)-y) for k in KS]
                    if y>100:er+=e
                    y+=v*1000/HZ
                er_=sorted(er);r.append('v%d %3.0f'%(v,sum(e_ for e_ in er)/len(er)));er=[]
            # 3. RT 0,1 mm: quanto a tecla anda, depois de virar, ate o teclado perceber
            tot=[]
            for v in(40,150):
                s=Se(b,0x20)
                for _ in range(500):s.passo({k:2500+g.gauss(0,sig) for k in KS})
                y=0
                while y<2200:y+=v*1000/HZ;x=inv(y,2500,1000);s.passo({k:x+g.gauss(0,sig) for k in KS})
                pico=y;vi={}
                while y>1000 and len(vi)<len(KS):
                    y-=v*1000/HZ;x=inv(y,2500,1000);s.passo({k:x+g.gauss(0,sig) for k in KS})
                    for k in KS:
                        if k not in vi and not s.bit(k)&1:vi[k]=pico-y
                tot.append('%3.0f'%(sum(vi.values())/max(1,len(vi))))
            r.append('RT solta apos '+'/'.join(tot))
            # 4. falsos: RT segurando parado no meio
            s=Se(b,0x20);f=0
            for _ in range(500):s.passo({k:2500+g.gauss(0,sig) for k in KS})
            y=0
            while y<2000:y+=15;x=inv(y,2500,1000);s.passo({k:x+g.gauss(0,sig) for k in KS})
            for _ in range(100):s.passo({k:x+g.gauss(0,sig) for k in KS})
            a={k:s.bit(k)&1 for k in KS}
            for _ in range(1200):
                s.passo({k:x+g.gauss(0,sig) for k in KS})
                for k in KS:
                    q=s.bit(k)&1;f+=q!=a[k];a[k]=q
            r.append('falsos %d'%f);print('ruido %.1f %-9s'%(sig,n[:9]),'; '.join(r),flush=True)
    i=(u32*6)()
    for n,b in B.items():
        g=random.Random(1);s=Se(b);t=0
        for _ in range(200):s.passo({k:2500+g.gauss(0,1) for k in KS})
        X.info(s.c,i);a=i[4]
        for _ in range(100):s.passo({k:2500+g.gauss(0,1) for k in KS})
        X.info(s.c,i);p=(i[4]-a)//100;a=i[4]
        for _ in range(100):s.passo({k:(1700 if k in KS[:3] else 2500)+g.gauss(0,1) for k in KS})
        X.info(s.c,i);print('instrucoes por leitura do teclado inteiro',n,p,'com 3 apertadas',(i[4]-a)//100)
