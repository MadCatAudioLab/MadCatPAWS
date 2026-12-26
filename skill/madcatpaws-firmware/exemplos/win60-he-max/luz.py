"""Luz: python3 luz.py patch.bin. Roda o motor de efeitos do firmware e le o que vai para os LEDs."""
import sys;sys.argv=[sys.argv[0],sys.argv[1]]
from testar import *
import testar
OFM=Tec(OF).r(0x20002eb0,24);MP=struct.unpack('<6I',OFM)
class L(Tec):
    def __init__(s,b,prep=(),efeito=8,liga=1):
        super().__init__(b);s.st[0x11214]=s.ret;X.marca(s.c,0x11214,1);s.w(0x20002eb0,OFM);s.chama(0x115f6)
        for p in prep:s.manda(pac(*p))
        s.w32(0x40000000,0);s.chama(0x12984,efeito);s.chama(0x10f4c,1)
        if not liga:s.w(0x20002e88,[s.r(0x20002e88,1)[0]&~1])
    def ef(s,e):X.poe(s.c,3,s.gp);s.chama(0x12984,e);s.chama(0x10f4c,1)
    def dma(s):
        n=s.a(1);b=s.r(0x20002470,n);v=[]
        for i in range(0,n//24*24,24):
            x=0
            for j in range(24):x=x<<1|(b[i+j]==0xf8)
            v.append(x)
        s.led.append((s.t-1000,v));s.ret()
    def quadro(s):
        X.poe(s.c,3,s.gp);s.chama(0x1167c);return s.led[-1][1]
    def laco(s):
        """um pedaco do laco de luz de verdade: do teste de luz ligada ate voltar ao comeco"""
        for r_,v in((3,s.gp),(2,0x20007d00),(18,0x20002e60),(9,0x20002e60),(19,0x20007de0)):X.poe(s.c,r_,v)
        s.w32(s.gp-0x69c,s.r32(s.gp-0x69c)&~0xa|1);n=len(s.led);X.poe(s.c,32,0x940e);s.anda(0x915a);return s.led[-1][1] if len(s.led)>n else None
SORTE=(14,15,16,17,21)
def cor(q):return aj(3,q|1<<24)
# ordem dos LEDs: descobre qual LED e cada tecla, pintando uma por vez
def mapa():
    k=L(PA,[aj(3,0x010000ff),aj(20,1|255<<24) if 0 else (60,[1,0x80+20,1,0,0,255])],1);base=k.quadro();o={}
    for r_ in range(1,6):
        for c in range(14):
            if not MP[r_]>>c&1:continue
            i=r_*21+c
            for w_ in range(4):k.manda(pac(*pal(5+w_,(1<<(i&31)) if i>>5==w_ else 0)))
            k.chama(0x1167c) if 0 else None
            k.manda(pac(60,[0,0x41,0,0,0,0]));v=k.quadro();d=[j for j in range(len(v)) if v[j]!=base[j]];o[i]=d
    return o
pal=lambda i,v:(60,[1,0x80+i]+list(struct.pack('<I',v&0xffffffff)))
def sel(l):
    m=[0]*4
    for i in l:m[i>>5]|=1<<(i&31)
    return [pal(5+j,m[j]) for j in range(4)]
if __name__=='__main__':
    dif=[]
    for e in range(1,22):
        a,b=L(OF,efeito=e),L(PA,efeito=e)
        for q in (a,b):
            for i in range(60):
                q.t+=17
                if i==20:q.w(q.gp-0x6d5,bytes([q.r(q.gp-0x6d5,1)[0]|2]))
                q.quadro()
        if a.led!=b.led:dif.append(e)
    ok('sem ajuste, 21 efeitos x 60 quadros iguais ao original',dif,[])
    LED=mapa();ok('cada tecla tem um LED so dela',(len(LED),sorted({len(v) for v in LED.values()}),len({v[0] for v in LED.values() if v})),(61,[1],61))
    LED={k:v[0] for k,v in LED.items() if v}
    TS=[1*21+1,1*21+2,3*21+1,5*21+6,2*21+13];idx={LED[i] for i in TS}
    # efeito do perfil so nas teclas escolhidas; o resto igual ao original, com todos os 21 efeitos por baixo
    ruins=[];anda={}
    for e in range(8,17):
        for a_ in range(1,22):
            o=L(OF,efeito=a_);p=L(PA,[aj(3,0x030000ff)]+sel(TS)+[pal(20,e|3<<8|1<<16)],a_);vs=set()
            for i in range(40):
                o.t+=17;p.t+=17;x=o.quadro();y=p.quadro();vs.add(tuple(y[j] for j in sorted(idx)))
                if [v for j,v in enumerate(x) if j not in idx]!=[v for j,v in enumerate(y) if j not in idx]:ruins.append((e,a_,i));break

            anda.setdefault(e,set()).add(len(vs))
    ok('efeito do perfil nao muda nenhuma outra tecla (9 efeitos x 21 por baixo)',[x for x in ruins if not(x[0] in SORTE and x[1] in SORTE)],[]);print('  dois efeitos sorteados juntos (dividem o sorteio, por isso saem diferentes):',sorted({x[:2] for x in ruins}))
    print('  quadros diferentes por efeito:',{e:sorted(v) for e,v in anda.items()})
    # igual ao mesmo efeito rodando no teclado todo
    f=[]
    for e in range(8,17):
        o=L(OF,efeito=e);p=L(PA,[aj(3,0x030000ff)]+sel(TS)+[pal(20,e|3<<8|1<<16)],1);x=[];y=[]
        for i in range(120):o.t+=17;p.t+=17;x.append([o.quadro()[LED[t]] for t in TS]);y.append([p.quadro()[LED[t]] for t in TS])
        f.append((e,x==y,len({tuple(v) for v in y})))
    print('  igual ao efeito no teclado todo:',f)
    # cores do perfil
    C4=[0xff0000,0x00ff00,0x0000ff,0xffff00]
    def quatro(ef):
        T4=TS[:4];lo=[0]*4;hi=[0]*4
        for n,i in enumerate(T4):
            if n&1:lo[i>>5]|=1<<(i&31)
            if n&2:hi[i>>5]|=1<<(i&31)
        return [aj(3,C4[0]|3<<24)]+sel(T4)+[pal(9+j,lo[j]) for j in range(4)]+[pal(13+j,hi[j]) for j in range(4)]+[pal(17+j,C4[j+1]) for j in range(3)]+[pal(20,ef)]
    k=L(PA,quatro(1),1);k.t+=17;v=k.quadro();print('  estatico, 4 cores:',[f'{v[LED[i]]:06x}' for i in TS[:4]])
    for e in range(8,17):
        k=L(PA,quatro(e|3<<8),1);S_=[]
        for i in range(200):
            k.t+=17;v=k.quadro();S_.append([v[LED[i]] for i in TS[:4]])
        puro=all((x and 1) in(0,1) for l in S_ for x in l);mx=[max(l[n]>>s&255 for l in S_ for s in(0,8,16)) for n in range(4)];mn=[min(max(l[n]>>s&255 for s in(0,8,16)) for l in S_) for n in range(4)]
        print(f'  L{e} com as cores do perfil: brilho de {mn} a {mx}, canais',[''.join('RGB'[i] for i,s in enumerate((16,8,0)) if any(l[n]>>s&255 for l in S_)) for n in range(4)] ,'(LED manda em outra ordem)')
    # sem tecla escolhida: acende a que tem a funcao do perfil atual, em qualquer camada
    def muda_led(k,base):
        v=k.quadro();return sorted(j for j in range(len(v)) if v[j]!=base[j])
    F2=[cam(0x1e,2,0xf108),cam(0x1f,2,0xf109),aj(3,0x030000ff),pal(20,1)]
    k=L(PA,F2[:2],1);b0=k.quadro();[k.manda(pac(*x)) for x in F2[2:]];a1=muda_led(k,b0)
    k.manda(pac(0,[112,1,255,255]));[k.manda(pac(*x)) for x in F2[:2]];k.ef(1);k.quadro();b1=k.quadro();[k.manda(pac(*x)) for x in F2[2:]];a2=muda_led(k,b1)
    ok('sem tecla escolhida: acende a do perfil (1 no perfil 1, 2 no perfil 2)',(a1,a2),([LED[22]],[LED[23]]))
    # duracao e fica
    B=sel([22])+[aj(3,1<<24|0x0000ff),pal(20,15|3<<8|1<<16|10<<24)]
    k=L(PA,B,1);b0=k.quadro();k.manda(pac(60,[0,0x41,0,0,0,0]));t0=k.t;h=[]
    for i in range(150):k.t+=10;h.append(bool(muda_led(k,b0)))
    ok('efeito por 1 s e volta ao normal',(all(h[:98]),any(h[101:])),(True,False))
    # acendendo aos poucos
    k=L(PA,sel([22])+[aj(3,0x010000ff),aj(4,2|50<<8|20<<16),pal(21,30)],1);k.quadro();k.manda(pac(60,[0,0x41,0,0,0,0]));t0=k.t;h=[]
    for t in range(0,1300,50):k.t=t0+t;h.append(k.quadro()[LED[22]]&255)
    print('  subida de 0,3 s, 0,5 s aceso, 0,2 apagado, 2 vezes:',h);ok('sobe aos poucos',(h[:7]==sorted(h[:7]) and h[0]==0,h[7]==47,h[11],h[14]),(True,True,0,0))
    # RGB desligado
    for ef in(0,1,8,15):
        k=L(PA,sel(TS)+[aj(3,0x0300ff00),aj(4,2|20<<8|20<<16),pal(20,ef|3<<8)],8,liga=0);h=[]
        for i in range(80):
            k.t+=17;v=k.laco()
            if v:h.append({j for j in range(len(v)) if v[j]})
        ok(f'RGB desligado, efeito {ef}: so as escolhidas acendem',(bool(h),set().union(*h)==idx),(True,True))
    k=L(PA,sel(TS)+[aj(3,0x0100ff00),pal(20,1|10<<24)],8,liga=0);k.manda(pac(60,[0,0x41,0,0,0,0]));h=[]
    for i in range(120):k.t+=17;v=k.laco();h.append(None if v is None else sum(map(bool,v)))
    print('  RGB desligado, 1 s:',h[:3],'...',[x for x in h if x is not None][-2:],'depois sem mandar nada:',h[-1]);ok('RGB desligado: no fim apaga tudo',[x for x in h if x is not None][-1],0)
    a,b=L(OF,efeito=8,liga=0),L(PA,efeito=8,liga=0);ok('RGB desligado e sem luz do perfil: igual ao original',[a.laco() for _ in range(20)],[b.laco() for _ in range(20)])
    # troca de perfil dispara
    k=L(PA,sel([22])+[aj(3,1<<24|255),pal(20,1|5<<24)],1);k.manda(pac(0,[112,1,255,255]));[k.manda(pac(*x)) for x in sel([23])+[aj(3,1<<24|255),pal(20,1|5<<24)]];k.t+=5000;k.laco();k.t+=5000;k.ef(1);b1=k.quadro();k.manda(pac(0,[112,0,255,255]));k.ef(1);k.t+=20;k.laco();x=muda_led(k,b1);ok('trocar de perfil acende a luz do perfil novo',x,[LED[22]])
    # custo e pilha
    def custo(b,prep,a_):
        k=L(b,prep,a_);[ (setattr(k,'t',k.t+17),k.quadro()) for _ in range(5)];i=(u32*6)();X.info(k.c,i);n=i[4];X.zera(k.c);[ (setattr(k,'t',k.t+17),k.quadro()) for _ in range(40)];X.info(k.c,i);return (i[4]-n)//40,0x2000f000-i[3]
    for a_ in(1,8,15):print(f'  L{a_} por baixo: instrucoes por quadro e pilha: original',custo(OF,[],a_),'v2 sem nada',custo(PA,[],a_),'piscar',custo(PA,[aj(3,0x03ff0000),aj(4,2|20<<8|20<<16)]+sel(TS),a_),{e:custo(PA,[aj(3,0x030000ff)]+sel(TS)+[pal(20,e|3<<8)],a_) for e in(8,12,14,15,16)})
    print('FALHAS',testar.falhas)
