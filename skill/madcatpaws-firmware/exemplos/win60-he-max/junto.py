"""Teclas e luz juntas, no mesmo processador: OFICIAL=... python3 junto.py a.bin [b.bin ...]
O laco das teclas tem prioridade maxima e roda uma vez por tique do sistema (1/3937 s); a luz so anda no tempo que ele deixa. Aqui os dois rodam com o codigo de verdade, um interrompendo o outro.
cpi (ciclos por instrucao, com as interrupcoes dentro) e suposicao nossa: por isso a tabela varre varios. Serve para comparar versoes."""
import sys,random;ARQ=sys.argv[1:];sys.argv=['x',ARQ[0]]
src=open('luz.py').read();exec(src[:src.index("if __name__")],globals())
import sensor as SE
KS=[l*21+c for l,c in SE.MP_];TIQUE=120000000/3937
class J(L):
    def comeca(s,cpi):
        s.cpi=cpi;s.cic=0.0;s.prazo=s.t+1200000;s.t0=s.t;s.q=[];s.i6=(u32*6)()
        h=lambda a,v:s.w(a,struct.pack('<126H',*[v]*126));U=SE.U
        s.w(SE.RAW,b'\xff'*252)
        for a,v in((U+0x8de,2500),(U+0x7e2,1000),(U+0xfc,20000),(U,20000),(U+0x1fa,1200),(U+0x5ea,100),(U+0x6e6,100),(U+0x4ee,0),(U+0x3f2,2000)):h(a,v)
        s.g=random.Random(1)
        def tick():s.hora();s.ret(s.t)
        def dorme():s.acorda=s.nt+(-(-s.a(0)*3937//1000));s.ret();s.dormindo=True
        def descansa():s.folga=s.a(0);s.ret()
        def dma():s.hora();s.q.append(s.cic/120000);s.led.append((s.t,s.r(0x20002470,24*NL)));s.ret()
        s.st[0x77b4]=descansa;s.st[0x77be]=dorme;X.marca(s.c,0x77be,1);s.st[0x112f6]=dma;s.st[0x17310]=s.st[0x172d8]=tick
        for r_,v in((3,s.gp),(2,0x20007d00),(19,s.gp-0x738),(21,0x200036aa),(22,0xff00)):X.poe(s.c,r_,v)
        s.w32(s.gp-0x738,s.t+50);s.w32(s.gp-0x69c,s.r32(s.gp-0x69c)&~0xa|1);X.poe(s.c,32,0x915a);s.dormindo=False;s.nt=0;s.kb=[];s.per=[];s.guarda()
    def hora(s):s.t=s.t0+int(s.cic/120000)
    def n(s):X.info(s.c,s.i6);return s.i6[4]|s.i6[5]<<32
    def guarda(s):s.ctx=[X.reg(s.c,i) for i in range(33)]
    def volta_ctx(s):
        for i,v in enumerate(s.ctx):X.poe(s.c,i,v)
    def teclas(s,ap,cmd):
        a=s.n();s.w(SE.RAW,b''.join(struct.pack('<H',int((1300 if k in ap else 2500)+s.g.gauss(0,1.5)) if k in KSS else 0xffff) for k in range(126)))
        s.chama(0x133de,SE.RAW,0x2000441c,500,0x4dc4)
        for p in cmd:s.manda(p)
        X.poe(s.c,9,s.prazo);s.volta();s.prazo=X.reg(s.c,9);s.folga=0
        X.poe(s.c,3,s.gp);X.poe(s.c,2,0x2000ec00);s.w32(0x2000ec08,s.t);X.poe(s.c,10,1);X.poe(s.c,32,0x8cfa);s.anda(0x8cfe);assert s.folga;return s.n()-a
    def corre(s,ms,ap=lambda ms:(),cmd=lambda ms:()):
        fim=s.cic+ms*120000
        while s.cic<fim:
            s.hora();m=s.cic/120000;c1=s.cic;d=s.teclas(ap(m),cmd(m))*s.cpi;s.kb.append(d);s.cic+=d
            v=int(s.cic//TIQUE)+s.folga;f=v*TIQUE;s.nt=int(s.cic//TIQUE)+(s.folga-1) # a luz fica com o que sobra ate o tique em que as teclas acordam
            if s.dormindo and s.acorda<=s.nt:s.dormindo=False
            if not s.dormindo:
                s.volta_ctx();ini=s.n();c0=s.cic;ff=f
                while not s.dormindo:
                    r=int((ff-c0)/s.cpi)-(s.n()-ini)
                    if r<=0:break
                    q=X.roda(s.c,0x7fff0,r);s.cic=c0+(s.n()-ini)*s.cpi
                    if q==1:s.st[X.reg(s.c,32)]()
                    elif q!=3:X.info(s.c,s.i6);raise Erro(f'cpu {q} pc {s.i6[1]:#x}')
                s.guarda()
            s.cic=f;s.per.append((f-c1)/120)
        return s.q
CPI=(1.2,1.6,2,2.2,2.4,2.5,2.6,2.7,2.8,3)
KSS=set(KS)
def mede(b,cpi,ap,cmd,ef=8,ms=1500):
    k=J(b,efeito=ef);k.comeca(cpi);q=k.corre(ms,ap,cmd);d=[y-x for x,y in zip(q[3:],q[4:])]
    if not d:return 'parada'
    m=sum(d)/len(d);return '%5.1f ms (desvio %.1f, maior %.1f) teclas %d%%, volta %.0f us, a mais longa %.0f'%(m,(sum((x-m)**2 for x in d)/len(d))**.5,max(d),100*sum(k.kb)/len(k.kb)/TIQUE,sum(k.per)/len(k.per),max(k.per))
if __name__=='__main__':
    B=[('oficial',OF)]+[(a,open(a,'rb').read()) for a in ARQ]
    nada=lambda m:();seg=lambda m:[KS[20]];tres=lambda m:KS[20:23]
    dig=lambda m:[KS[(int(m/70)*7)%60]] if m%70<45 else []
    for nome,ap in(('parado',nada),('uma segura',seg),('tres seguras',tres),('digitando',dig)):
        for cpi in CPI:
            for n_,b in B:print(f'{nome:13} cpi {cpi:<4}{n_:11}',mede(b,cpi,ap,nada),flush=True)
