"""Ritmo da luz: OFICIAL=... python3 ritmo.py saida.bin [antes.bin]. Roda a tarefa de luz inteira (0x915a, com a espera dela) e mede o intervalo entre os quadros que vao aos LEDs.
A espera acorda na virada do milissegundo. O processador a 144 MHz e a parte dele que sobra para a luz sao suposicao nossa: valem para comparar versoes, nao como medida do teclado."""
import sys,random;ANT=sys.argv[2] if len(sys.argv)>2 else None;sys.argv=sys.argv[:2]
src=open('luz.py').read();exec(src[:src.index("if __name__")],globals())
class R(L):
    def tarefa(s,ms,sobra=1.0,trava=0,seed=1,ef=8):
        """sobra: parte do processador que fica para a luz; trava: atraso sorteado, ate tantos ms, cada vez que a tarefa acorda"""
        rnd=random.Random(seed);s.ini=s.t;s.rel=float(s.t);s.q=[];s.cont=0;s.dormiu=0;i=(u32*6)()
        def conta():
            X.info(s.c,i);n=i[4]|i[5]<<32;s.rel+=(n-s.cont)/144000/sobra;s.cont=n;s.t=int(s.rel)
        def dorme():
            conta();s.dormiu+=1;s.rel=float(int(s.rel)+s.a(0))+rnd.random()*trava;s.t=int(s.rel);s.ret()
        def tick():conta();s.ret(s.t)
        def dma():conta();s.q.append(s.rel);s.led.append((s.t,s.r(0x20002470,24*NL)));s.ret()
        s.st[0x77be]=dorme;X.marca(s.c,0x77be,1);s.st[0x17310]=tick;s.st[0x172d8]=tick;s.st[0x112f6]=dma
        X.info(s.c,i);s.cont=i[4]|i[5]<<32
        for r_,v in((3,s.gp),(2,0x20007d00),(19,s.gp-0x738),(21,0x200036aa),(22,0xff00)):X.poe(s.c,r_,v)
        s.w32(s.gp-0x738,s.t+50);s.w32(s.gp-0x69c,s.r32(s.gp-0x69c)&~0xa|1);X.poe(s.c,32,0x915a)
        while s.rel-s.ini<ms:
            X.poe(s.c,1,0);s.anda(0x940e) if 0 else None
            q=X.roda(s.c,0x7fff0,2000000)
            if q==1:s.st[X.reg(s.c,32)]();continue
            if q==3:continue
            X.info(s.c,i);raise Erro(f'cpu {q} pc {i[1]:#x} end {i[2]:#x}')
        return s.q
def mede(b,**k):
    t=R(b,efeito=k.get('ef',8));q=t.tarefa(4000,**k);d=[y-x for x,y in zip(q[3:],q[4:])];m=sum(d)/len(d)
    return round(m,2),round((sum((x-m)**2 for x in d)/len(d))**.5,2),round(min(d),1),round(max(d),1)
if __name__=='__main__':
    print('quadro da luz: media, desvio, menor e maior intervalo, em ms');pior=0;certo=[]
    for nome,k in(('folga',{}),('metade do processador',dict(sobra=.5)),('um quarto',dict(sobra=.25)),('atrasos de ate 2 ms',dict(trava=2)),('um quarto e atrasos de ate 4 ms',dict(sobra=.25,trava=4))):
        l=[(n,mede(b,**k)) for n,b in(('oficial',OF),*((('antes',open(ANT,'rb').read()),) if ANT else ()),('novo',PA))];print(f'  {nome:32}',*(f'{n} {v}' for n,v in l),sep='  ');certo.append(abs(l[-1][1][0]-20)<.1)
    ok('novo: 20 ms em media, em toda carga',certo,[True]*5)
    print('FALHAS',testar.falhas)
