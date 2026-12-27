# v5: teclas de mouse. O envio do cabo e imitado: le o relatorio quando a bandeira esta ligada e zera o movimento, como os tres caminhos do fabricante
from lab import *
Lab.semradio=True
C=E=0
def ok(n,a,b):
    global C,E
    if a==b:C+=1
    else:E+=1;print('FALHA',n,'\n   veio',str(a)[:200],'\n   quer',str(b)[:200])
ESQ,DIR,CIM,BAI,SOB,DES='0100f6fb','0100f605','0100f7fb','0100f705','0100f501','0100f5ff'
for of,no in(('2304_v309','pro_v5'),('2307_v306','ultra_v5')):
    if not quais(no):continue
    K=dict(zip((ESQ,DIR,CIM,BAI,SOB,DES,'0100f000','0100f100','0100f200','0100f300','0100f400'),(8,14,20,26,32,38,9,15,21,27,33)))
    def novo(fw=no,**k):
        x=P(fw,**k)
        for c,t in K.items():x.put(t,c)
        return x
    s16=lambda b:int.from_bytes(b,'little',signed=True)
    def envia(x):
        A=x.A;F_=A.FILA
        if not x.b(F_)&1:return None
        r=x.m_(A.RATO if hasattr(A,'RATO') else R_,8);x.w(F_,x.b(F_)&~1);x.w((A.RATO if hasattr(A,'RATO') else R_)+2,bytes(6));return r[1],s16(r[2:4]),s16(r[4:6]),s16(r[6:7])
    def passa(x,ms,cada=5):
        """anda o tempo de 5 em 5 ms; cada = de quanto em quanto tempo o relatorio sai. O envio de x.tick apaga a bandeira: aqui nao"""
        o=[]
        for i in range(ms//5):
            x.tick(envia=False)
            if (i+1)*5%cada==0:
                r=envia(x)
                if r:o.append(((i+1)*5,)+r)
        return o
    tot=lambda o:tuple(sum(r[i] for r in o) for i in(2,3,4))
    x=novo();R_=x.A.RATO;ap=lambda c:x.ev(K[c],1);so=lambda c:x.ev(K[c],0)
    ok('padrao de fabrica do ajuste',x.man(0xd7,14,0)[8:11],bytes([0x20,3,15]))
    def anda(c,ms=1000,cada=5):
        envia(x);ap(c);r=[(0,)+(envia(x) or (0,0,0,0))];r+=passa(x,ms,cada);so(c);resto=passa(x,200,cada);return r,resto
    for c,v in((DIR,(1,0,0)),(ESQ,(-1,0,0)),(BAI,(0,1,0)),(CIM,(0,-1,0))):
        r,z=anda(c);ok(f'800 DPI {c}: 1 s',tot(r),tuple(q*801 for q in v));ok('  primeiro passo na hora',r[0][2:5],v);ok('  constante',{abs(a[2]+a[3]) for a in r[1:]},{4});ok('  solta e para',z,[])
    for c,v in((SOB,1),(DES,-1)):r,z=anda(c);ok(f'roda {c}: 15 por segundo',tot(r),(0,0,v*16));ok('  para',z,[]);ok('  um passo por vez',{abs(a[4]) for a in r if a[4]},{1})
    # DPI e roda ajustados
    for d,w in((50,1),(400,7),(1234,33),(3200,60),(4000,60),(10000,100)):
        ok('grava',x.man(0xd7,15,0,0,0,1,d=bytes([d&255,d>>8,w]),v=60)[1]!=0xee,True);ok('le',x.man(0xd7,14,0)[8:11],bytes([d&255,d>>8,w]));x.f.voltas(40)
        for cada in(5,10,15,30): # cabo e radio mais lento: a mesma velocidade
            r,z=anda(DIR,3000,cada);t=tot(r)[0]+tot(z)[0];ok(f'{d} DPI, envio a cada {cada} ms',abs(t-1-3*d)<=1,True)
        r,z=anda(SOB,3000);ok(f'roda {w}',abs(tot(r)[2]-1-3*w)<=1,True)
    ok('fora da faixa',[x.man(0xd7,15,0,0,0,1,d=bytes(q))[1] for q in([9,0,15],[0x11,0x27,15],[32,3,0],[32,3,101])],[0xee]*4)
    x.man(0xd7,15,0,0,0,1,d=bytes([0x20,3,15]),v=60);x.f.voltas(40)
    # juntas
    envia(x);ap(DIR);ap(BAI);r=[(0,)+envia(x)]+passa(x,500);so(BAI);r2=passa(x,500);so(DIR);ok('diagonal',tot(r),(401,401,0));ok('solta uma, a outra segue',tot(r2),(400,0,0))
    ap(DIR);ap(ESQ);envia(x);ok('opostas se anulam',tot(passa(x,300)),(0,0,0));so(DIR);ok('volta a esquerda',tot(passa(x,300)),(-240,0,0));so(ESQ);ok('nada sobra',passa(x,300),[])
    # botoes com movimento (arrastar) e sozinhos, contra o oficial
    B_={'0100f000':1,'0100f100':2,'0100f200':4,'0100f300':8,'0100f400':16}
    for c,v in B_.items():
        envia(x);ap(c);ok('aperta botao',envia(x),(v,0,0,0));ap(DIR);r=[envia(x)]+[q[1:] for q in passa(x,100)];ok('arrasta',{q[0] for q in r},{v});so(DIR);passa(x,20);so(c);ok('solta botao',envia(x),(0,0,0,0))
    o=novo(of);y=novo()
    for c in B_:
        for p in(1,0):o.ev(K[c],p);y.ev(K[c],p);ok('botao igual ao oficial',y.m_(R_,8),o.m_(R_,8))
    # duas teclas com a mesma direcao: a mesma velocidade; soltar a primeira nao para a segunda
    x.put(44,DIR);envia(x);ap(DIR);x.ev(44,1);envia(x);ok('mesma direcao em duas teclas',tot(passa(x,300)),(240,0,0));so(DIR);ok('  a segunda segue',tot(passa(x,300)),(240,0,0));x.ev(44,0);ok('  para',passa(x,100),[])
    # tecla subiu e o evento de soltar se perdeu
    ap(DIR);envia(x);x.w(x.A.BAIXO+K[DIR]//6,0);ok('soltar perdido: para',tot(passa(x,300)),(0,0,0))
    # em camada Fn, no tap/hold e por profundidade
    x=novo();x.put(3,'0a010100');x.fnm(1,50,CIM);x.ap(3,2);x.dp[50]=120;x.roda(1);x.dp[50]=300;x.roda(1);envia(x);r=[]
    for _ in range(100):
        for k,d in x.dp.items():x.le(k,d)
        x.tick(envia=False);q=envia(x);r+=[(0,)+q] if q else []
    ok('na Fn2, por profundidade',tot(r),(0,-405,0));x.so(3,1);envia(x);r=[]
    for _ in range(60):x.tick(envia=False);q=envia(x);r+=[(0,)+q] if q else []
    ok('soltar a Fn antes: continua ate soltar a tecla',tot(r)[1]<-200,True);x.so(50,3);envia(x);ok('solta',passa(x,200),[])
    x=novo();x.modo(10,3,20);x.put(10,BAI);x.put(10,'00000400',1);x.rec(10,2,0,200,0,0,0);x.ap(10,60);x.w(R_+2,bytes(6));x.w(x.A.FILA,x.b(x.A.FILA)&~1);r=passa(x,300);ok('no segurar do tap/hold',tot(r),(0,240,0));x.so(10,4);envia(x);ok('  solta',passa(x,200),[])
    # guardado: religa, e nao mexe em Caps e avisos
    x.man(0xd7,13,2,d=bytes([1,9,8,7]),v=60);x.man(0xd7,15,0,0,0,1,d=bytes([0x40,6,22]),v=60);x.f.voltas(60);z=novo(flash=x.m_(0x08028000,0x18000),sujo=3);ok('religado',(z.man(0xd7,14,0)[8:11],z.man(0xd7,12,2)[8:12]),(bytes([0x40,6,22]),bytes([1,9,8,7])))
    z.w(z.A.PENDE,z.b(z.A.PENDE)|2);z.f.voltas(80);ok('padrao de fabrica',z.man(0xd7,14,0)[8:11],bytes([0x20,3,15]))
    # pela rotina de envio do cabo, no laco de verdade: tudo o que o patch somou sai, e uma vez so
    n=novo();n.w(n.A.FILA,n.b(n.A.FILA)&~1);n.w(R_+2,bytes(6));pac=[];nt=[0]
    ES={'2304':0x08011a2c,'2307':0x080121a0}[n.m];bl=lambda a:int(next(MD().disasm(n.f.D[a-0x08000000:][:4],a)).op_str[1:],16)
    EST=bl(ES+8);LIMPA={'2304':0x08015be4,'2307':0x08017d3c}[n.m];USB={'2304':0x080159f0,'2307':0x08017b4a}[n.m]
    n.w(EST,H('03207047'));n.w(LIMPA,H('7047'));n.w(USB,H('7047'));[n.u.ctl_remove_cache(q,q+16) for q in(EST,LIMPA,USB)] # USB configurado e pronto; o que ia para ele e anotado
    h1=n.u.hook_add(UC_HOOK_CODE,lambda u,*_:pac.append(s16(n.m_(R_+2,2))) if u.reg_read(UC_ARM_REG_R1)==0x82 and u.reg_read(UC_ARM_REG_R2)==R_ else 0,begin=USB,end=USB+1)
    n.ev(K[DIR],1)
    for i in range(200):n.w(n.A.TIQUE,1);n.w(n.A.FILA+0xb,1);n.f.voltas(1);nt[0]+=1
    n.ev(K[DIR],0)
    for i in range(5):n.w(n.A.FILA+0xb,1);n.f.voltas(1)
    n.u.hook_del(h1);ok('rotina de envio do cabo: tudo sai, uma vez so',(sum(pac),s16(n.m_(R_+2,2)),len(pac)>=200),(801,0,True))
    print(n.m,'mouse: certos',C,'errados',E);C=E=0
    def conta(x,f):
        k=[0];h=x.u.hook_add(UC_HOOK_CODE,lambda u,a,s,_:k.__setitem__(0,k[0]+1));f();x.u.hook_del(h);return k[0]
    y=novo();o=novo(of)
    for q in(o,y):q.w(q.A.TIQUE,1)
    a,b=[conta(q,lambda:q.chama(q.tempo_)) for q in(o,y)];y.ev(K[DIR],1);y.w(y.A.TIQUE,1);c=conta(y,lambda:y.chama(y.tempo_));print(f'   tique de 5 ms: oficial {a}, nosso {b}, com o cursor andando {c}')
