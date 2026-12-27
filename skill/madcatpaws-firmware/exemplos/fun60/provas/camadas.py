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
    q,w='00001400','00001a00'
    fab=n.m_(0x0802a800,0x800);f4=fab[25*4:][:4].hex();f3=fab[0x200+13*4:][:4].hex()
    fn(0,13,'0e000000');fn(0,19,'00000500')
    t(FN,1);ok('Fn+2 BT1, Fn+3 B, Fn+4 de fabrica',[t(13),t(19),t(25)],['0e000000','00000500',f4]);t(FN,0)
    fn(1,Q,'00001e00');fn(1,W_,'0e000500');fn(0,Q,'00002000')
    b=n.m_(0x0802a800,0x800);ok('gravar na Fn2 nao copia a Fn1',(b[Q*4:Q*4+4].hex(),b[0x200+Q*4:][:4].hex(),b[0x200+13*4:][:4].hex()),('00002000','00001e00',f3))
    tec(C,'0a010100');tec(R,'0a010200');ok('sem Fn',[t(Q),t(W_)],[q,w])
    t(C,1);ok('Fn1 segura',t(Q),'00002000');t(R,1);ok('Fn1+Fn2: a ultima',[t(Q),t(W_)],['00001e00','0e000500'])
    t(R,0);ok('volta a Fn1',t(Q),'00002000');t(C,0);ok('solta tudo',t(Q),q)
    t(R,1);t(Q,1);t(R,0);ok('soltar a Fn antes',t(Q,0),['00001e00']);ok('principal',t(Q),q)
    t(Q,1);t(R,1);ok('apertada antes solta a propria',t(Q,0),[q]);t(R,0)
    t(R,1);ok('vazia na Fn2 = principal',t(X),'00001b00');t(R,0)
    tec(C,'0a010201')
    def toque(k,p=3):t(k,1);n.passos(p);t(k,0)
    toque(C);ok('one-shot',[t(Q),t(Q)],['00001e00',q])
    toque(C);ok('one-shot e Shift',[t(4,1),t(Q),t(4,0),t(Q)],[['0000e100'],'00001e00',['0000e100'],q])
    t(C,1);ok('one-shot segura',[t(Q),t(W_)],['00001e00','0e000500']);t(C,0);ok('nao sobra',t(Q),q)
    toque(C);n.passos(299);ok('3 s',t(Q),'00001e00');toque(C);n.passos(301);ok('depois de 3 s',t(Q),q)
    toque(C);toque(C);ok('de novo cancela',t(Q),q);toque(C,31);ok('0,3 s nao arma',t(Q),q)
    tec(C,'0a010202');toque(C);ok('toggle',[t(Q),t(W_),t(Q)],['00001e00','0e000500','00001e00']);toque(C);ok('toggle off',t(Q),q)
    fn(1,C,'00000500');toque(C);r=t(Q);toque(C);ok('volta para casa',[r,t(Q)],['00001e00',q]);fn(1,C,'00000000')
    tec(R,'0a010100');toque(C);t(R,1);r=t(Q);t(R,0);ok('Fn1 sobre toggle',[r,t(Q)],['00002000','00001e00']);toque(C)
    old=n.m_(0x0802a800+E_*4,4).hex()
    fn(0,E_,'0a010202');t(R,1);t(E_);t(R,0);r=t(Q);t(E_);ok('toggle dentro da Fn1',[r,t(Q)],['00001e00',q])
    fn(0,E_,'0a010201');t(R,1);t(E_);t(R,0);ok('one-shot dentro da Fn1',[t(Q),t(Q)],['00001e00',q]);fn(0,E_,old)
    t(FN,1);ok('Fn de fabrica',t(Q),'00002000');t(FN,0)
    ap=lambda *x,d=b'':n.man(0xd7,*x,d=d)
    i=ap(0);ok('versao',i[:7].hex(),'d7004d5003ff00');antes=n.m_(0x0802a800,0x800)
    ap(2,2,1,Q,1,d=H('0e000200'));ok('mascara',ap(0)[6],4);ok('comum intacta',n.m_(0x0802a800,0x800)==antes,True)
    ok('leitura',ap(4,2,1,0)[8+Q*4:][:4].hex(),'0e000200')
    tec(C,'0a010200');ok('perfil 1 na comum',ap(4,0,1,0)[8+Q*4:][:4].hex(),'00001e00')
    n.man(4,2,v=60);ok('perfil ativo',n.b(n.A.PERFIL),2);n.man(0x0a,2,C,0,0,1,0,d=H('0a010200'))
    t(C,1);ok('no perfil 3',[t(Q),t(W_)],['0e000200','0e000500']);t(C,0)
    t(C,1);t(Q,1);n.man(4,0,v=60);ok('trocar de perfil apertada',t(Q,0),['0e000200']);t(C,0);nada()
    t(C,1);ok('perfil 1',t(Q),'00001e00');t(C,0)
    for pg in range(9):ap(1,1,0,pg,pg==8,d=bytes([pg+1]*56))
    g=n.m_(0x08038800,504);ok('9 paginas',all(g[j]==j//56+1 for j in range(504)),True)
    ok('mascara',ap(0)[6],6);n.man(0xd7,3,1,0);ok('desligar o 2',(ap(0)[6],n.m_(0x08038800,8).hex()),(4,'ff'*8))
    n.man(0xd7,3,3,1);ok('ligar o 4',(ap(0)[6],n.m_(0x08039800,504)==n.m_(0x0802a800,504)),(12,True))
    ok('fora da faixa',[ap(*z)[1] for z in((2,4,0,1,1),(2,0,4,1,1),(2,0,0,126,1),(1,0,0,9,1),(12,0,0,0),(5,4,0,0),(5,0,127,0),(5,0,255,19),(6,0,127,0,1),(6,4,1,0,1))],[0xee]*10)
    r=bytearray(64);r[:6]=[0xd7,2,0,0,8,1];n.f.manda(bytes(r),20);ok('soma errada',ap(0)[6],12)
    def cru(*a,d):
        b=bytearray(64);b[:len(a)]=bytes(a);b[7]=255-(sum(b[:7])&255);b[8:8+len(d)]=d;n.w(n.f.buf+2,bytes(b));n.w(n.f.buf,1);n.chama(n.Y['comando'])
    cru(0x10,0,0,A,0,0,1,d=H('00002300'));cru(0x10,0,1,A,0,0,1,d=H('00002400'));n.f.voltas(60)
    b=n.m_(0x0802a800,0x800);ok('gravacoes coladas',(b[A*4:][:4].hex(),b[0x200+A*4:][:4].hex(),b[0x200+Q*4:][:4].hex()),('00002300','00002400','00001e00'))
    # opcoes novas: gravar, ler, religar
    n.d7(6,0,9,0,0,d=bytes([1,21,4,1,5,0]));n.d7(6,0,126,0,1,d=bytes([0x22,0,0x20,3]));n.d7(6,2,21,0,1,d=bytes([2,3,200,0,150,0]))
    le=lambda p,k:n.man(0xd7,5,p,k,0)[8:16].hex()
    pg=n.man(0xd7,5,0,255,1)[8:64];ok('opcoes relidas',(le(0,9),le(0,126),le(2,21),pg[16:24].hex(),n.man(0xd7,5,0,255,18)[8:16].hex(),ap(0)[14]),('0115040105000000','2200200300000000','0203c80096000000','0115040105000000','2200200300000000',5))
    fl=n.m_(0x08028000,0x18000);n2=P(no,flash=fl,sujo=1);n=n2;ap=lambda *x,d=b'':n.man(0xd7,*x,d=d)
    ok('religado com RAM suja',(ap(0)[8:12].hex(),ap(0)[6],ap(0)[14],le(0,9)),('00000000',12,5,'0115040105000000'))
    t(C,1);ok('Fn2+Q guardado',t(Q),'00001e00');t(C,0);n.man(4,2,v=60);t(C,1);ok('perfil 3 guardado',t(Q),'0e000200');t(C,0);n.man(4,0,v=60)
    n.d7(6,2,255,0,1);ok('apagar opcoes do perfil 3',(ap(0)[14],le(2,21)),(1,'00'*8))
    n.w(n.A.PENDE,n.b(n.A.PENDE)|2);n.f.voltas(80);ok('padrao de fabrica apaga tudo',(ap(0)[6],ap(0)[14]),(0,0))
    print(n.m,'camadas e comandos: certos',bm[0],'errados',bm[1])
for no in quais('pro_v3','ultra_v3'):roda(no)
