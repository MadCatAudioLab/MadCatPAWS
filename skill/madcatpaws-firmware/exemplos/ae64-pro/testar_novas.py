"""python3 -B testar_novas.py oficial.bin modificado.bin   Sticky keys, mouse, cores do Caps e da Fn, luz do perfil e memoria. Qualquer falha = nao gravar."""
from simulador import *; import random,sys,struct
O,N=sys.argv[1:3]; ruim=n=0
LS,CAPS,A_,B_,G_,FN=(4,0),(3,0),(3,1),(3,2),(3,3),(5,9); LC=(5,0); F2,PINT,MOSTR=0x8d12c,0x8cfc4,0x8ccf4; ZERO=0x807e0
KQ,MQ=0x8d2c8,0x8d2a8
P=lambda b:struct.unpack('<%dI'%(len(b)//4),b); u32=lambda v:struct.pack('<I',v&0xffffffff)
def ok(nome,a,b):
    global n,ruim; n+=1
    if a!=b: ruim+=1; print('FALHA',nome,'->',str(a)[:300],'esperado',str(b)[:300])
    else: print(n,nome,'ok')
def grava(t,i,*b): r=t.cmd(5,6,*b,i,0); assert r[2:8]==[*b,i,0x4d],(i,b,r[:8])
def le(t,i): return tuple(t.cmd(5,6,0,0,0,0,i,1)[2:6])
W32=lambda v:list(u32(v))
class Luz(Teclado):
    """tarefa da luz: um quadro a cada 10 ms; devolve as 90 cores do quadro"""
    def __init__(s,*a,**k):
        super().__init__(*a,**k); s.mask=[]
        s.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:(s.mask.append(s.r(0)),s.volta(0)),None,0x80033318,0x80033318); s.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:s.volta(0),None,0x80033354,0x80033354); s.call(0x8002b446); s.or_(0x8d36c,0x200)
        # um sorteio para cada motor: o segundo nao pode mudar o desenho do primeiro nem na comparacao
        s.mot=0; s.rnd=[random.Random(1),random.Random(2),random.Random(3)]
        s.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:setattr(s,'mot',{0x80ac0:0,0x80ce8:1}.get(s.r(1),2)),None,0x8002ad92,0x8002ad92)
        s.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:s.volta(s.rnd[s.mot].getrandbits(15)),None,0x80037010,0x80037010)
    def quadro(s,ms=10):
        s.t+=ms; s.w(s.e['tick'],u32(s.t)); s.call(0x8002b468); return P(s.m(F2,360))
# ---------------- sticky
M_={LS:0xe1,LC:0xe0,A_:4,B_:5,G_:7}
def texto(t):
    t.ms(1200); ks=set(); out=[]
    for _,q,b in t.saida:
        if q!=KQ: continue
        for x in b[2:8]:
            if x and x not in ks: out.append((b[0],x))
        ks={x for x in b[2:8] if x}
    assert t.saida==[] or [b for _,q,b in t.saida if q==KQ][-1]==bytes(8) or not any([b for _,q,b in t.saida if q==KQ][-1][:1]),'modificador preso'
    assert t.m(t.e['qtd'],4)==bytes(4) and t.m(0x8d548,3)==bytes(3),'sobrou algo'
    return out
def stk(mods=0xff,ms=800,f=N):
    t=Teclado(f,M_); grava(t,45,ms&255,ms>>8,mods,0) if f==N else 0; return t
def sticky():
    t=stk(); t.toca(LS); t.toca(A_); t.toca(B_); ok('sticky: Shift, a, b = A b',texto(t),[(2,4),(0,5)])
    t=stk(); t.toca(LS); t.ms(900); t.toca(A_); ok('sticky: passou do tempo',texto(t),[(0,4)])
    t=stk(); t.ap(LS); t.ms(30); t.toca(A_); t.so(LS); t.ms(30); t.toca(B_); ok('sticky: Shift segurado com a, depois b',texto(t),[(2,4),(0,5)])
    t=stk(); t.toca(LS); t.toca(LC); t.toca(A_); t.toca(B_); ok('sticky: Shift, Ctrl, a',texto(t),[(3,4),(0,5)])
    t=stk(1); t.toca(LS); t.toca(A_); ok('sticky: so o Ctrl ligado',texto(t),[(0,4)])
    t=stk(); t.toca(LS); t.ap(A_); t.ms(5); t.ap(B_); t.ms(40); t.so(A_,B_); ok('sticky: a e b encavaladas = A b',texto(t),[(2,4),(0,5)])
    # sorteio contra um modelo escrito a parte
    random.seed(11); dif=0; ev=0
    for rod in range(16):
        mods=random.choice([0xff,2,1]); ms=random.choice([200,400,800]); t=stk(mods,ms); arm={}; virt={}; press=set(); esp=[]; on=set()
        for _ in range(45):
            k=random.choice([LS,LC,A_,B_,G_]); agora=t.t
            virt={m:h for m,h in virt.items() if agora-h<ms-0}
            c=M_[k]; mod=c>=0xe0
            if k in on:
                on.discard(k); t.so(k)
                if mod:
                    press.discard(c)
                    if c in arm:
                        h=arm.pop(c)
                        if agora-h<ms: virt[c]=h
            else:
                on.add(k); t.ap(k)
                if mod:
                    press.add(c)
                    if mods>>(c&7)&1 and c not in virt: arm[c]=agora
                else:
                    b=0
                    for m in press|set(virt): b|=1<<(m&7)
                    esp.append((b,c)); arm={}; virt={}
            t.ms(random.choice([12,25,60,130,ms+30])); ev+=1
            # um limite cair a menos de 3 ms de um evento e ambiguo no modelo: afasta
            while any(abs(t.t-h-ms)<4 for h in[*arm.values(),*virt.values()]): t.ms(1)
        t.so(*on)
        g=texto(t)
        if g!=esp: dif+=1; print('   dif',rod,[ (i,x,y) for i,(x,y) in enumerate(zip(g,esp)) if x!=y][:3],len(g),len(esp))
    ok(f'sticky: sorteio de {ev} eventos contra o modelo',dif,0)
    # Fn limpa a lista: nada fica preso
    t=stk(); t.poe(FN,0,0xf101); t.poe(FN,4,0xf101); t.toca(LS); t.toca(FN); t.toca(A_); r=texto(t); ok('sticky + Fn: nada preso',len(r),1)
# ---------------- mouse
def soma(t,i): return sum(struct.unpack('b',b[i:i+1])[0] for _,q,b in t.saida if q==MQ)
def mouse():
    MM={A_:0x4700,B_:0x4600,G_:0x4900,LS:0x4a01,LC:0x4100,CAPS:0x4200}
    for dpi in(100,800,2400,10000):
        t=Teclado(N,MM); grava(t,44,dpi&255,dpi>>8,20,0); t.ap(A_); t.ms(1000); t.so(A_); t.ms(40); s=soma(t,2); ok(f'mouse {dpi}: {s} contagens em 1 s',abs(s-dpi)<=max(4,dpi*.04),True)
        t=Teclado(N,MM); grava(t,44,dpi&255,dpi>>8,20,0); t.ap(B_); t.ms(500); t.so(B_); t.ms(40); s=soma(t,2); ok(f'   esquerda, 0,5 s: {s}',abs(s+dpi/2)<=max(4,dpi*.06),True)
    t=Teclado(N,MM); t.ap(LS); t.ms(1000); t.so(LS); t.ms(40); s=soma(t,4); ok(f'roda 15 por s: {s}',14<=s<=17 and soma(t,2)==0,True)
    t=Teclado(N,MM); t.ap(A_,G_); t.ms(500); t.so(A_,G_); t.ms(40); x,y=soma(t,2),soma(t,3); ok(f'diagonal: {x},{y}',abs(x-400)<20 and abs(y-400)<20,True)
    # botao: um relatorio ao apertar, um ao soltar; arrastar; soltar um nao solta o outro
    t=Teclado(N,MM); t.ap(LC); t.ms(60); t.so(LC); t.ms(60); ok('clique',[b.hex() for _,q,b in t.saida if q==MQ],['0401000000','0400000000'])
    t=Teclado(N,MM); t.ap(LC); t.ms(20); t.ap(CAPS); t.ms(20); t.so(LC); t.ms(20); t.so(CAPS); t.ms(20); ok('dois botoes',[b[1] for _,q,b in t.saida if q==MQ],[1,3,2,0])
    t=Teclado(N,MM); t.ap(LC); t.ms(20); t.ap(A_); t.ms(200); t.so(A_); t.ms(50); b=[b[1] for _,q,b in t.saida if q==MQ]; t.so(LC); t.ms(20); ok('arrastar',(set(b),[b[1] for _,q,b in t.saida if q==MQ][-1]),({1},0))
    t=Teclado(N,MM); t.ap(A_); t.ms(100); t.so(A_); t.ms(100); k=len(t.saida); t.ms(300); ok('soltou, parou',len(t.saida),k)
    ts=[t_ for t_,q,b in t.saida if q==MQ]; ok('um relatorio a cada 4 ms ou mais',min(b-a for a,b in zip(ts[1:],ts[2:]))>=4,True)
    ok('flag do mouse apagada',P(t.m(0x8d374,4))[0]&0x100,0)
# ---------------- luz
def luz():
    # tudo de fabrica: quadro igual ao oficial, em varios modos, com Caps e Fn
    for op in(0,1,3):
        for modo in(0,1,3,8,13,16):
            r=[]
            for f in(O,N):
                t=Luz(f,{A_:4}); t.w(0x80f15,[op,modo]); x=[]
                t.w(PINT,b''.join(u32(0xff102030+i) if i%7==0 and i!=45 else bytes(4) for i in range(90))) if modo==3 else 0
                for q in range(40): 
                    if q==20: t.or_(0x8d3a4,2)
                    x.append(t.quadro())
                r.append((x,t.mask if op else 0))
            if r[0]!=r[1]: break
        else: continue
        break
    ok('luz de fabrica identica a oficial (18 modos, com Caps)',r[0]==r[1],True)
    fn={(0,1):0x1e,(1,1):0x4700,(2,1):0xf101,(3,1):0xf205,(3,2):0xf206,(3,3):0xf301,(4,1):0xf501,(5,1):1,(3,4):0x30e9,(3,5):0x1106,(4,3):0xffff,(4,4):0}
    r=[]
    for f in(O,N):
        t=Luz(f); [t.w(t.M((l,c)),struct.pack('<8H',*[fn.get((l,c),1)]*8)) for l in range(6) for c in range(21)]; t.or_(0x8d374,0x20); r.append(t.quadro())
    ok('cores da Fn de fabrica iguais as oficiais',[hex(x) for x in r[0]],[hex(x) for x in r[1]])
    novas=[0xff000000|0x111111*(i+1) for i in range(8)]
    for i,c in enumerate(novas): grava(t,i,*W32(c))
    q=t.quadro(); ok('cores da Fn escolhidas',[q[l*15+c] for l,c in((0,1),(1,1),(2,1),(3,2),(3,1),(3,3),(5,1),(4,1))],[novas[i] for i in(1,2,3,4,5,6,7,3)])
    # Caps: cor nova, com RGB ligado e desligado; sem Caps segue o RGB mesmo pintado
    t=Luz(N); grava(t,0,0,0x80,0xff,0xff); t.w(PINT+180,u32(0xffffffff)); t.w(0x80f15,[3,1]); a=t.quadro(); x=Luz(N); x.w(0x80f15,[3,1]); a=(a,x.quadro()); t.or_(0x8d3a4,2); b=t.quadro()
    ok('Caps: apagado segue o RGB, aceso com a cor',(a[0]==a[1],hex(b[45])),(True,'0xffff8000'))
    t.w(0x80f15,[0]); m=[]
    for z in(1,2,3): grava(t,8,z,0,0,0); t.mask=[]; q=t.quadro(); m.append((t.mask[-1]&3,hex(q[45]),sum(1 for x in q if x&0xffffff)))
    ok('Caps com o RGB desligado: sul, norte, ambos',m,[(z,'0xffff8000',1) for z in(1,2,3)])
    t.w(0x80f15,[0]); t.w(0x8d3a4,bytes(4)); 
    # luz do perfil
    MASK=lambda ks:[sum(1<<(x&31) for x in ks if x>>5==w) for w in range(3)]
    def prep(teclas,cor=0xffff0000,jeito=(3,20,20,255),fade=31,ef=(0,0,0,0),mais=(),op=3,modo=0,f=N,perfil=0,bit=0,**k):
        t=Luz(f,**k); t.w(0x82a5c,[perfil]); t.w(0x80f15,[op,modo]); grava(t,9+perfil,*W32(cor)); grava(t,13+perfil,*jeito); m=MASK(teclas); m[2]|=fade<<26|bit<<31
        for i in range(3): grava(t,17+3*perfil+i,*W32(m[i]))
        grava(t,31,*ef)
        for j,(c,ks) in enumerate(mais):
            grava(t,32+4*j,*W32(c)); [grava(t,33+4*j+i,*W32(v)) for i,v in enumerate(MASK(ks))]
        for _ in range(60): t.quadro()
        return t
    TE=[16,31,45,89]
    t=prep(TE); rgb=t.quadro(); t.or_(0x8d36c,8); s=[t.quadro() for _ in range(160)]; ac=[q[16]==0xffff0000 for q in s]
    ok('pisca 3 x 200/200 ms',''.join('#' if x else '.' for x in ac).rstrip('.'),('#'*20+'.'*20)*2+'#'*20)
    ok('   so as teclas escolhidas mudam',all(q[i]==rgb[i] for q in s for i in range(90) if i not in TE) and all(len({q[i] for i in TE})==1 for q in s[:100]),True)
    ok('   no fim volta ao RGB',s[-1]==rgb,True)
    t=prep(TE,jeito=(3|0x80,20,20,255)); t.or_(0x8d36c,8); s=[t.quadro() for _ in range(160)]; ok('pisca e fica aceso',s[-1][16],0xffff0000)
    t=prep(TE,jeito=(127,10,10,255)); s=[t.quadro()[16]==0xffff0000 for _ in range(400)]; ok('sem parar',s.count(True),200)
    t=prep(TE,jeito=(1,100,0,50),fade=5); t.or_(0x8d36c,8); s=[t.quadro()[16]&0xffffff for _ in range(180)]; v=[(x>>16)/255 for x in s]
    ok('acende aos poucos em 500 ms, fade de 500 ms depois do tempo aceso',(v[0]<.05,all(v[i]<=v[i+1]+.01 for i in range(50)),all(x==1 for x in v[50:100]),),(True,)*3)
    t=prep(TE,mais=[(0xff00ff00,[17,18]),(0xff0000ff,[60]),(0xffffffff,[61])],jeito=(127,100,0,255)); q=t.quadro(); ok('quatro cores',[hex(q[i]) for i in(16,17,18,60,61)],['0xffff0000','0xff00ff00','0xff00ff00','0xff0000ff','0xffffffff'])
    t=prep([],jeito=(127,100,0,255),bit=1); t.w(t.M((2,5))+4,struct.pack('<H',0xf205)); q=t.quadro(); ok('tecla do perfil (Fn2), sem segurar a Fn',hex(q[35]),'0xffff0000')
    t=prep(TE,cor=0,jeito=(127,100,0,255)); x=Luz(N); x.w(0x80f15,[3,0]); a=t.quadro(); [x.quadro() for _ in range(60)]; ok('cor 0 = desligada',a==x.quadro(),True)
    # efeitos L1 a L20 nas teclas escolhidas; o resto fica identico ao teclado sem luz do perfil
    viva=0
    for e in range(1,21):
        r=[]
        for liga in(0,1):
            t=prep(TE+[20,50,70,75],ef=(e if liga else 0,0,80,0),cor=0xff00ff00 if liga else 0,modo=8,f=N); r.append([t.quadro() for _ in range(150)])
        fora=[i for i in range(90) if i not in TE+[20,50,70,75]]
        if any(a[i]!=b[i] for a,b in zip(*r) for i in fora): ok(f'L{e}: o resto mudou',1,0)
        dentro={q[i] for q in r[1] for i in(16,20,31,45,50,70,75,89)}
        if any(c&0xff00ff for c in dentro): ok(f'L{e}: cor errada',[hex(c) for c in dentro][:5],'so verde')
        viva+=any(c&0xff00 for c in dentro)
    ok('L1 a L20: resto do teclado intacto, cor certa; acendem sem digitar',viva>=16,True)
    # o quadro normal com o RGB em L8 e L14 (guardam coisas fora do estado) e a luz do perfil em L8/L14
    for m in(7,13):
        for e in(8,14):
            r=[]
            for liga in(0,1): t=prep(TE,ef=(e if liga else 0,0,80,0),cor=0xff00ff00 if liga else 0,modo=m); r.append([[x for i,x in enumerate(t.quadro()) if i not in TE] for _ in range(300)])
            ok(f'RGB em L{m+1} com L{e} por cima: RGB intacto',r[0]==r[1],True)
    t=prep(TE,ef=(1,10,80,0),fade=31); t.or_(0x8d36c,8); s=[t.quadro()[16]==0xffff0000 for _ in range(130)]; ok('efeito por 1 s ao entrar',(all(s[25:95]),any(s[101:])),(True,False))
    t=prep(TE,ef=(1,0,80,0),op=0); q=t.quadro(); q=t.quadro(300); ok('RGB desligado: so as teclas do perfil',([hex(q[i]) for i in TE],sum(1 for x in q if x&0xffffff)),(['0xffff0000']*4,4))
    # troca de perfil pela tecla: some o indicador antigo da Sparklink, entra o nosso
    t=Luz(N,{A_:0xf206}); t.w(0x80f15,[3,0]); a=[t.quadro() for _ in range(5)][-1]; t.toca(A_); b=[t.quadro() for _ in range(5)][-1]; ok('perfil 2 pela tecla',t.m(0x82a5c,1)[0],1)
    # testar (29)
    t=prep(TE,jeito=(1,20,20,255)); grava(t,29,0,0,0,0); ok('testar agora',hex(t.quadro()[16]),'0xffff0000')
    # lixo na RAM: a partida zera tudo ate o fim da nossa area
    d=open(N,'rb').read(); o=0x80034b74-0x80020000; lui,ad=struct.unpack_from('<2I',d,o); fim=(lui>>12<<12)+((ad>>20^0x800)-0x800); ok('partida zera ate',hex(fim),'0x8d9a8')
# ---------------- memoria
def memoria():
    def salva(t):
        for _ in range(4): t.t+=600; t.w(t.e['tick'],u32(t.t)); t.call(t.e['salva'])
    random.seed(5); t=Teclado(N,{A_:4}); val={}
    for i in[*range(8),*range(9,29),*range(31,44)]: val[i]=tuple(random.randrange(256) for _ in range(4)); grava(t,i,*val[i])
    val[8]=(3,0,0,0); val[44]=(0x40,6,30,0); val[45]=(0xf4,1,0x22,0); [grava(t,i,*val[i]) for i in(8,44,45)]
    salva(t); fl=t.m(0x800a0000,0x60000)
    z=Teclado(N,flash=fl); ok('46 ajustes salvos e lidos ao ligar',{i:le(z,i) for i in val},val)
    o,l=Teclado(O,flash=fl),Teclado(O); ok('oficial le a memoria deixada pelo novo',[o.m(a,k)==l.m(a,k) for a,k in((0x80f10,0x60),(0x82a50,24),(0x828d0,128),(0x82950,256))],[True]*4)
    o.w(0x80f16,[5]); o.or_(0x8d378,1); salva(o); z=Teclado(N,flash=o.m(0x800a0000,0x60000)); ok('oficial grava por cima, novo le de volta',{i:le(z,i) for i in val},val); ok('   e a luz do oficial tambem',z.m(0x80f16,1)[0],5)
    # perfis separados e muitas gravacoes (area cheia e regravada)
    t=Teclado(N,{A_:0xf205,B_:0xf206},flash=fl); t.toca(B_); assert t.m(0x82a5c,1)[0]==1; salva(t); grava(t,45,0,2,1,0); salva(t); t.poe(A_,0,0xf205); t.toca(A_); salva(t); t.poe(B_,0,0xf206); ok('sticky por perfil',le(t,45),val[45]); t.toca(B_); salva(t); ok('   perfil 2',le(t,45),(0,2,1,0))
    a=le(t,9); 
    for k in range(400): grava(t,0,k&255,k>>8,1,2); grava(t,10,k&255,k>>8,3,4); salva(t) if k%1==0 else 0
    fl=t.m(0x800a0000,0x60000); z=Teclado(N,{A_:0xf205,B_:0xf206},flash=fl); ok('400 gravacoes seguidas',(le(z,0),le(z,10),le(z,45),le(z,9)),((143,1,1,2),(143,1,3,4),(0,2,1,0),a))
    o=Teclado(O,flash=fl); ok('   oficial ainda le',o.m(0x80f10,0x60)[5:0x30],z.m(0x80f10,0x60)[5:0x30])
def pilha():
    for f in(O,N):
        t=Luz(f,{A_:0x4700,LS:0xe1}); mi=[1<<32]
        if f==N: grava(t,45,32,3,255,0); grava(t,9,0,0,255,255); grava(t,17,255,255,255,255); 
        t.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:mi.__setitem__(0,min(mi[0],u.reg_read(UC_RISCV_REG_SP))))
        t.toca(LS); t.ap(A_); t.ms(8); t.so(A_); t.ms(8); a=0x99000-mi[0]; mi[0]=1<<32
        for e in((1,8,14,16) if f==N else(1,8,14,16)):
            if f==N: grava(t,31,e,0,80,0)
            t.w(0x80f16,[e-1]); [t.quadro() for _ in range(3)]
        b=0x99000-mi[0]; mi[0]=1<<32; [ (t.or_(0x8d378,9),[ (setattr(t,'t',t.t+600),t.w(t.e['tick'],u32(t.t)),t.call(t.e['salva'])) for _ in range(3)]) ]
        print('pilha',f,'laco',a,'luz',b,'salvar',0x99000-mi[0],'de 4096')
# ---------------- tudo junto
def misto():
    # partida real: zera a RAM suja
    t=Fw(N); t.w(0x8d000,b'\xa5'*0x1000); t.call(0x80034b52); ok('partida: RAM propria zerada, o que vem depois intacto',(t.m(0x8d430,0x578)==bytes(0x578),t.m(0x8d9a8,64)==b'\xa5'*64),(True,True))
    H=lambda *x:struct.pack('<%dH'%len(x),*x); random.seed(77); ev=preso=0
    for rod in range(24):
        T={LS:0xe1,LC:0xe0,A_:4,B_:random.choice([0x4100,0x4700,5]),G_:7,CAPS:0x39,FN:0xf101}; t=Teclado(N,T,voltas=2); grava(t,45,0x20,3,random.choice([255,2]),0)
        for k in(LS,CAPS,A_):
            if random.random()<.6:
                d=H(random.choice([4,0x1226,0xe1,0x39,0x4100]),random.choice([0xe1,0xf101,0xe0,0x4700]),random.choice([100,200]),random.choice([0,0,0x2f,0xe2]),200)+bytes([random.choice([0,1]),0xa5,0,0,0,0])
                assert t.cmd(6,2,*k,3,*d)[4]!=0xff
        on=set()
        for _ in range(70): k=random.choice(list(T)); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,4,12,40,150,300])); ev+=1
        t.so(*on); t.ms(1500); k=[b for _,q,b in t.saida if q==KQ]; m=[b for _,q,b in t.saida if q==MQ]
        x=(not k or k[-1]==bytes(8), not m or m[-1][1]==0, t.m(t.e['qtd'],4)==bytes(4), t.m(0x8d548,3)==bytes(3), t.m(0x8d435,1)==b'\0')
        preso+=not all(x)
    ok(f'tudo ligado junto, {ev} eventos: sessoes com algo preso',preso,0)
PARTES=dict(misto=misto,sticky=sticky,mouse=mouse,luz=luz,memoria=memoria,pilha=pilha)
for p in sys.argv[3:] or PARTES: PARTES[p]()
print('RESULTADO','TUDO CERTO' if not ruim else f'{ruim} FALHAS')
