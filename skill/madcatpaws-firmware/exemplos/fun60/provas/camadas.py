from lab import *
import sys
Lab.semradio=True
Q,W_,E_,A,X,C,R=8,14,20,9,22,3,27
def roda(no):
    bm=[0,0]
    def ok(nome,v,certo):
        bm[v!=certo]+=1
        if v!=certo:print('FALHA',nome,f'\n   veio {v}\n   quer {certo}')
    n=P(no);FN=65 if n.m=='2307' else 71;bx=n.A.BAIXO
    def tec(k,h):return n.man(0x0a,0,k,0,0,1,0,d=H(h))
    def fn(f,k,h,s=0):return n.man(0x10,s,f,k,0,0,1,d=H(h))
    def t(k,p=None):
        if p is not None:return [c for c,_ in n.ev(k,p)]
        a=n.ev(k,1);b=n.ev(k,0);return a[0][0] if a and b and a[0][0]==b[0][0] and (a[0][1],b[0][1])==(1,0) else ('ERRO',a,b)
    def nada():
        for k in range(84):
            if n.b(bx+k//6)>>k%6&1:n.ev(k,0)
    T0=n.m_(n.A.FABRICA,0x200);f4=T0[25*4:][:4].hex();RA=59 if n.m=='2307' else 65
    ap=lambda *x,d=b'':n.man(0xd7,*x,d=d)
    i=ap(0);ok('versao',i[:7].hex(),'d7004d5005ff00');ok('recursos 2',i[15],0x7f if n.m=='2304' else 0x3f)
    # ---- padrao: a tecla Fn do teclado e a Fn1, com o mapa de fabrica; Fn2 e Fn3 vazias; Fn + R-Alt livre
    pag=lambda p,sf:b''.join(ap(4,p,sf,g)[8:64] for g in range(9))
    ok('Fn1 de fabrica nos 4 perfis',[pag(p,0)==T0[:504] for p in range(4)],[True]*4);ok('Fn1 do Mac',pag(0,2),n.m_(n.A.FABRICA+0x400,504));ok('Fn2 e Fn3 vazias',{pag(p,s) for p in range(4) for s in(1,3,4,5)},{bytes(504)})
    O=P({'pro_v5':'2304_v309','ultra_v5':'2307_v306'}[no]);O.ev(FN,1);n.ev(FN,1)
    ok('cada tecla da Fn igual a de fabrica',[k for k in range(84) if k not in(FN,RA) and [O.ev(k,1),O.ev(k,0)]!=[n.ev(k,1),n.ev(k,0)]],[]);ok('Fn + R-Alt livre',t(RA),'0000e600');O.ev(FN,0);n.ev(FN,0);n.f.voltas(60);n=P(no)
    q,w='00001400','00001a00'
    tec(X,'0a0b0000');ok('trocar Fn1/Fn2 nao faz nada',([c for c in t(X,1)],[c for c in t(X,0)]),(['00000000'],['00000000']));tec(X,'00001b00')
    fn(0,13,'0e000000');fn(0,19,'00000500')
    t(FN,1);ok('Fn+2 BT1, Fn+3 B, Fn+4 de fabrica',[t(13),t(19),t(25)],['0e000000','00000500',f4]);t(FN,0)
    # pelo comando do site oficial (10 e 90): vai para o perfil em uso
    fn(1,Q,'00001e00');fn(1,W_,'0e000500');fn(0,Q,'00002000');c0=n.m_(0x0802a800,0x800)
    of=lambda s,f:b''.join(n.man(0x90,s,f,0xff,g) for g in range(8))
    ok('comando 90 le o do perfil',(of(0,0)[Q*4:][:4].hex(),of(0,1)[Q*4:][:4].hex(),of(0,1)[13*4:][:4].hex(),of(0,0)[:504]==pag(0,0),of(0,1)[:504]==pag(0,1)),('00002000','00001e00','00000000',True,True))
    ok('so no perfil 1',(ap(0)[6],pag(1,0)==T0[:504]),(1,True))
    n.man(0x10,1,1,0xff,0,56,0,d=bytes([7]*56));n.man(0x10,1,1,0xff,8,56,1,d=bytes([9]*56));g=pag(0,3);ok('comando 10 por pagina',(g[:56],g[56:448]==bytes(392),g[448:]),(bytes([7]*56),True,bytes([9]*56)))
    n.man(0x10,1,1,0xff,9,56,1,d=bytes([5]*56));n.man(0x10,1,1,0xff,0,200,1,d=bytes([5]*56));n.man(0x10,2,0,Q,0,0,1,d=H('05050505'));ok('comando 10 fora da faixa',pag(0,3),g)
    tec(C,'0a010000');tec(R,'0a010100');ok('sem Fn',[t(Q),t(W_)],[q,w])
    t(C,1);ok('Fn1 segura',t(Q),'00002000');t(R,1);ok('Fn1+Fn2: a ultima',[t(Q),t(W_)],['00001e00','0e000500'])
    t(R,0);ok('volta a Fn1',t(Q),'00002000');t(C,0);ok('solta tudo',t(Q),q)
    t(R,1);t(Q,1);t(R,0);ok('soltar a Fn antes',t(Q,0),['00001e00']);ok('principal',t(Q),q)
    t(Q,1);t(R,1);ok('apertada antes solta a propria',t(Q,0),[q]);t(R,0)
    t(R,1);ok('vazia na Fn2 = principal',t(X),'00001b00');t(R,0)
    # vazia = a da camada anterior, Fn3 -> Fn2 -> Fn1 -> principal, como no MK60. 0a 0b = nao faz nada
    a3=lambda c:ap(2,0,4,X,1,d=H(c))
    fn(0,X,'00003a00');t(R,1);ok('vazia na Fn2 = Fn1',t(X),'00003a00');t(R,0);tec(R,'0a010200');t(R,1);ok('vazia na Fn3 e na Fn2 = Fn1',t(X),'00003a00');t(R,0)
    fn(1,X,'00003b00');t(R,1);ok('vazia na Fn3 = Fn2',t(X),'00003b00');t(R,0);a3('00003c00');t(R,1);ok('com funcao na Fn3',t(X),'00003c00');t(R,0)
    a3('0a0b0000');t(R,1);ok('em branco na Fn3 nao faz nada',t(X) in('',[],None,'00000000'),True);print('   em branco:',t(X));t(R,0);ok('fora da Fn a tecla volta',t(X),'00001b00')
    a3('00000000');fn(1,X,'0a0b0000');t(R,1);ok('em branco na Fn2 segura a Fn1',t(X) in('',[],None,'00000000'),True);t(R,0)
    fn(1,X,'00000000');fn(0,X,'00000000');t(R,1);ok('vazia em todas = principal',t(X),'00001b00');t(R,0);tec(R,'0a010100')
    def toque(k,p=3):t(k,1);n.passos(p);t(k,0)
    # os tres modos nas tres camadas, em qualquer tecla e na propria tecla Fn
    ap(2,0,4,Q,1,d=H('00000600'));ok('Fn3 gravada',(ap(0)[6],pag(0,4)[Q*4:][:4].hex(),pag(0,5)==bytes(504)),(0x11,'00000600',True))
    for L,vale in((0,'00002000'),(1,'00001e00'),(2,'00000600')):
        for tk in(C,FN):
            tec(tk,f'0a010{L}00' if 0 else f'0a01{L:02x}00');t(tk,1);r=[t(Q),t(Q)];t(tk,0);ok(f'Fn{L+1} momentary na tecla {tk}',r+[t(Q)],[vale,vale,q])
            tec(tk,f'0a01{L:02x}01');toque(tk);ok(f'Fn{L+1} one-shot na tecla {tk}',[t(Q),t(Q)],[vale,q])
            tec(tk,f'0a01{L:02x}02');toque(tk);r=[t(Q),t(Q)];toque(tk);ok(f'Fn{L+1} toggle na tecla {tk}',r+[t(Q)],[vale,vale,q])
    tec(FN,'0a010000')
    # tres seguras ao mesmo tempo
    tec(C,'0a010100');tec(R,'0a010200');t(FN,1);t(C,1);t(R,1);r=[t(Q)];t(R,0);r.append(t(Q));t(C,0);r.append(t(Q));t(FN,0);ok('tres Fn seguras',r+[t(Q)],['00000600','00001e00','00002000',q])
    t(R,1);t(FN,1);t(FN,0);ok('soltar a ultima volta a outra',t(Q),'00000600');t(R,0);ok('solta',t(Q),q)
    tec(R,'0a010100')
    tec(C,'0a010101')
    toque(C);ok('one-shot',[t(Q),t(Q)],['00001e00',q])
    toque(C);ok('one-shot e Shift',[t(4,1),t(Q),t(4,0),t(Q)],[['0000e100'],'00001e00',['0000e100'],q])
    t(C,1);ok('one-shot segura',[t(Q),t(W_)],['00001e00','0e000500']);t(C,0);ok('nao sobra',t(Q),q)
    toque(C);n.passos(299);ok('3 s',t(Q),'00001e00');toque(C);n.passos(301);ok('depois de 3 s',t(Q),q)
    toque(C);toque(C);ok('de novo cancela',t(Q),q);toque(C,31);ok('0,3 s nao arma',t(Q),q)
    tec(C,'0a010102');toque(C);ok('toggle',[t(Q),t(W_),t(Q)],['00001e00','0e000500','00001e00']);toque(C);ok('toggle off',t(Q),q)
    fn(1,C,'00000500');toque(C);r=t(Q);toque(C);ok('volta para casa',[r,t(Q)],['00001e00',q]);fn(1,C,'00000000')
    tec(R,'0a010000');toque(C);t(R,1);r=t(Q);t(R,0);ok('Fn1 sobre toggle',[r,t(Q)],['00002000','00001e00']);toque(C)
    fn(0,E_,'0a010102');t(R,1);t(E_);t(R,0);r=t(Q);t(E_);ok('toggle dentro da Fn1',[r,t(Q)],['00001e00',q])
    fn(0,E_,'0a010101');t(R,1);t(E_);t(R,0);ok('one-shot dentro da Fn1',[t(Q),t(Q)],['00001e00',q]);fn(0,E_,'00000000')
    # ---- cada perfil com as suas
    ap(2,2,1,Q,1,d=H('0e000200'));ok('mascara',ap(0)[6],0x15);ok('a Fn do fabricante nao e mexida',n.m_(0x0802a800,0x800)==c0,True)
    ok('leitura',ap(4,2,1,0)[8+Q*4:][:4].hex(),'0e000200');ok('o perfil 3 comeca com a Fn1 de fabrica',pag(2,0),T0[:504])
    tec(C,'0a010100');ok('perfil 1 igual',ap(4,0,1,0)[8+Q*4:][:4].hex(),'00001e00')
    n.man(4,2,v=60);ok('perfil ativo',n.b(n.A.PERFIL),2);n.man(0x0a,2,C,0,0,1,0,d=H('0a010100'))
    t(C,1);ok('no perfil 3',[t(Q),t(W_)],['0e000200','00001a00']);t(C,0)
    t(FN,1);ok('Fn1 do perfil 3',[t(25),t(13)],[f4,T0[13*4:][:4].hex()]);t(FN,0)
    t(C,1);t(Q,1);n.man(4,0,v=60);ok('trocar de perfil apertada',t(Q,0),['0e000200']);t(C,0);nada()
    t(C,1);ok('perfil 1',t(Q),'00001e00');t(C,0)
    for pg in range(9):ap(1,1,0,pg,pg==8,d=bytes([pg+1]*56))
    g=n.m_(0x08038800,504);ok('9 paginas',all(g[j]==j//56+1 for j in range(504)),True)
    for pg in range(9):ap(1,1,5,pg,pg==8,d=bytes([pg+3]*56))
    ok('9 paginas da Fn3 do Mac',(pag(1,5),pag(1,4)),(bytes(j//56+3 for j in range(504)),bytes(504)))
    ok('mascara',ap(0)[6],0x37);ap(3,1,0);ap(3,1,1);n.f.voltas(60);ok('perfil 2 de volta ao padrao',(ap(0)[6],pag(1,0)==T0[:504],pag(1,5)==bytes(504)),(0x15,True,True))
    ok('fora da faixa',[ap(*z)[1] for z in((2,4,0,1,1),(2,0,6,1,1),(2,0,0,126,1),(1,0,0,9,1),(4,0,6,0),(3,0,2),(3,4,0),(12,4),(13,4),(17,0,0,0),(14,1),(5,4,0,0),(5,0,127,0),(5,0,255,19),(6,0,127,0,1),(6,4,1,0,1))],[0xee]*16)
    r=bytearray(64);r[:6]=[0xd7,2,3,0,8,1];n.f.manda(bytes(r),20);ok('soma errada',ap(0)[6],0x15)
    def cru(*a,d):
        b=bytearray(64);b[:len(a)]=bytes(a);b[7]=255-(sum(b[:7])&255);b[8:8+len(d)]=d;n.w(n.f.buf+2,bytes(b));n.w(n.f.buf,1);n.chama(n.Y['comando'])
    cru(0x10,0,0,A,0,0,1,d=H('00002300'));cru(0x10,0,1,A,0,0,1,d=H('00002400'));cru(0xd7,2,0,4,A,1,d=H('00002500'));cru(0xd7,2,3,0,A,1,d=H('00002600'));n.f.voltas(60)
    ok('gravacoes coladas',[pag(p,s)[A*4:][:4].hex() for p,s in((0,0),(0,1),(0,4),(3,0))]+[pag(0,1)[Q*4:][:4].hex(),pag(0,4)[Q*4:][:4].hex()],['00002300','00002400','00002500','00002600','00001e00','00000600'])
    ap(3,3,0);n.f.voltas(60)
    # Windows/Mac pelo app: so no Pro, com o mesmo efeito de segurar Fn + O
    sis=lambda z=None:(z or n).b(n.A.PERFIL+4)&7
    if n.m=='2304':
        ap(16,1);n.f.voltas(40);ok('Mac pelo app',(sis(),n.man(0x89,0,0,255,255,255,255)[1]),(2,1));fn(0,X,'00003a00',1);t(FN,1);ok('Fn1 do Mac',t(X),'00003a00');t(FN,0);n.f.voltas(400);ok('religou no Mac',sis(P(no,flash=n.m_(0x08028000,0x18000))),2)
        ok('fora da faixa',ap(16,2)[1],0xee);ap(16,0);n.f.voltas(400);ok('Windows pelo app',(sis(),sis(P(no,flash=n.m_(0x08028000,0x18000)))),(0,0));t(FN,1);ok('Fn1 do Windows intacta',t(X)!='00003a00',True);t(FN,0)
        v=0;t(FN,1);t(56,1)
        while not sis() and v<900:n.f.voltas(20);v+=20
        t(56,0);t(FN,0);n.f.voltas(20);ok('segurar Fn + O tambem troca',sis(),2);ap(16,0);n.f.voltas(40)
    else:ok('sem o comando no Ultra',(ap(16,1)[1],sis()),(0xee,0))
    # so no Pro: o atalho de fabrica em qualquer tecla e camada, segurando 3 s; um toque nao troca
    def segura(k,fnk=None,mx=900):
        a=sis();v=0
        if fnk is not None:t(fnk,1)
        t(k,1)
        while sis()==a and v<mx:n.f.voltas(20);v+=20
        t(k,0)
        if fnk is not None:t(fnk,0)
        n.f.voltas(1500);return sis(),v<mx
    if n.m=='2304':
     ini=sis();tec(X,'0a050300');t(X);n.f.voltas(400);ok('um toque nao troca',sis(),ini)
     s1=segura(X);s2=segura(X);ok('atalho na camada principal vai e volta',(s1,s2),((2-ini,True),(ini,True)));tec(X,'00001b00')
     for z in(0,1):
         fn(0,X,'0a050300',z);fn(1,X,'0a050300',z);[ap(2,0,4+y,X,1,d=H('0a050300')) for y in(0,1)] if z else 0
     for cam in range(3):tec(C,f'0a01{cam:02x}00');s1=segura(X,C);s2=segura(X,C);ok(f'atalho na Fn{cam+1}',(s1,s2),((2-ini,True),(ini,True)))
     for z in(0,1):fn(0,X,'00000000',z);fn(1,X,'00000000',z);ap(2,0,4+z,X,1,d=bytes(4))
    tec(C,'0a010100')
    # opcoes: gravar, ler, religar
    n.d7(6,0,9,0,0,d=bytes([1,21,4,1,5,0]));n.d7(6,0,126,0,1,d=bytes([0x22,0,0x20,3]));n.d7(6,2,21,0,1,d=bytes([2,3,200,0,150,0]))
    le=lambda p,k:n.man(0xd7,5,p,k,0)[8:16].hex()
    pg=n.man(0xd7,5,0,255,1)[8:64];ok('opcoes relidas',(le(0,9),le(0,126),le(2,21),pg[16:24].hex(),n.man(0xd7,5,0,255,18)[8:16].hex(),ap(0)[14]),('0115040105000000','2200200300000000','0203c80096000000','0115040105000000','2200200300000000',5))
    fl=n.m_(0x08028000,0x18000);n2=P(no,flash=fl,sujo=1);n=n2;ap=lambda *x,d=b'':n.man(0xd7,*x,d=d)
    ok('religado com RAM suja',(ap(0)[8:12].hex(),ap(0)[6],ap(0)[14],le(0,9)),('00000000',0x15,5,'0115040105000000'))
    t(C,1);ok('Fn2+Q guardado',t(Q),'00001e00');t(C,0);tec(C,'0a010200');t(C,1);ok('Fn3+Q guardado',t(Q),'00000600');t(C,0);n.man(4,2,v=60);t(C,1);ok('perfil 3 guardado',t(Q),'0e000200');t(C,0);n.man(4,0,v=60)
    n.d7(6,2,255,0,1);ok('apagar opcoes do perfil 3',(ap(0)[14],le(2,21)),(1,'00'*8))
    # arquivo da memoria com a Fn alterada pelo oficial: nao conta mais
    n.w(n.A.PENDE,n.b(n.A.PENDE)|2);n.f.voltas(80);ok('padrao de fabrica apaga tudo',(ap(0)[6],ap(0)[14],pag(0,0)==T0[:504],pag(0,4)==bytes(504)),(0,0,True,True))
    print(n.m,'camadas e comandos: certos',bm[0],'errados',bm[1])
for no in quais('pro_v5','ultra_v5'):roda(no)
