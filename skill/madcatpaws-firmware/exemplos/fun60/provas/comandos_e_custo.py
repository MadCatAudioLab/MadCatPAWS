from lab import *
PAR={'2304':('2304_v309','pro_v4'),'2307':('2307_v306','ultra_v4')}
fora={0x7f,0xac,0x2c,0x30,0xd7,1,0x10,0x90} # 10 e 90 agora sao do perfil: camadas.py
for m in quais(*PAR):
    OF,NO=PAR[m]
    o,n=Lab(OF),Lab(NO);r=random.Random(3);dif=[];q=0;A=o.A
    RA=59 if m=='2307' else 65
    def fl(x): # sem o R-Alt do mapa Fn de fabrica, que o patch esvazia
        b=bytearray(x.m_(0x08028000,0xF800))
        for f in range(4):b[0x2800+f*0x200+RA*4:0x2804+f*0x200+RA*4]=bytes(4)
        return bytes(b)
    for i in range(2500):
        c=r.choice([3,4,5,6,7,8,9,0xa,0xb,0xc,0x10,0x11,0x12,0x16,0x17,0x1b,0x80,0x83,0x84,0x85,0x87,0x88,0x89,0x8a,0x8b,0x8f,0x90,0x91,0x97,0x9b,0xe5]+list(range(0x80,0x100)))
        if c in fora:continue
        a=[c]+[r.randrange(4),r.randrange(4),r.choice([0,1,2,5,9,13,64,125,255]),r.randrange(8),r.randrange(2),r.randrange(4)]
        if c>=0x80:a[3]=r.choice([0,1,5,255]);a[4]=r.randrange(8)
        if c in(4,9,0xa,0x10):a[1]&=1 if c in(9,0x10) else 3
        if c==0x10:
            a[2]=o.b(A.PERFIL+5)&1
            if a[1]!=(o.b(A.PERFIL+4)>>1&3):continue
        if c==9:a[1]=0;a[2]&=1
        d=r.randbytes(56);X=o.man(*a,d=d,v=6);Y=n.man(*a,d=d,v=6);q+=1
        if X!=Y:dif.append((bytes(a).hex(),X[:12].hex(),Y[:12].hex()))
        if q%100==0 and fl(o)!=fl(n):print('memoria difere apos',bytes(a).hex());break
    print(m,'comandos',q,'respostas diferentes',len(dif),dif[:3],'ajustes iguais',fl(o)==fl(n))
    def conta(x,f):
        k=[0];h=x.u.hook_add(UC_HOOK_CODE,lambda u,a,s,_:k.__setitem__(0,k[0]+1));f();x.u.hook_del(h);return k[0]
    o,n=P(OF),P(NO);A=o.A
    le=lambda x,k,d:x.chama(VARRE[m],k%6,k//6,d)
    def tab(nome,f,prep=None):
        if prep:[prep(x) for x in(o,n)]
        a,b=conta(o,lambda:f(o)),conta(n,lambda:f(n));print(f'   {nome}: oficial {a}, nosso {b} ({b-a:+d})')
    def evs(x):
        for k in(8,14,20,13):x.ev(k,1);x.ev(k,0)
    tab('8 eventos de tecla',evs)
    tab('leitura de tecla comum parada',lambda x:le(x,8,5));tab('leitura de tecla comum em movimento',lambda x:le(x,8,100))
    tab('volta sem tique',lambda x:x.chama(x.tempo_),lambda x:x.w(A.TIQUE,0))
    tab('tique de 5 ms',lambda x:x.chama(x.tempo_),lambda x:x.w(A.TIQUE,1))
    tab('10 ms parado',lambda x:x.passos(1))
    tab('laco principal, 30 voltas',lambda x:x.f.voltas(30))
    def prep(x):x.modo(9,7);x.modo(21,7);x.par(9,21)
    tab('par sem opcoes nossas, leitura',lambda x:(le(x,9,100),le(x,9,110)),prep)
    for md,nm in((0,'ultima (com fundo)'),(4,'RS')):
        n.rec(9,1,21,md,1,5,0);[x.dp.clear() for x in(o,n)]
        for x in(o,n):
            for k in(9,21):x.at[k]=-1;x.le(k,0)
        tab(f'par {nm}: apertar A',lambda x:x.le(9,300));tab(f'par {nm}: A segura, leitura',lambda x:x.le(9,296))
        tab(f'par {nm}: apertar D junto',lambda x:x.le(21,310));tab(f'par {nm}: as duas, leitura',lambda x:x.le(21,306));tab(f'par {nm}: soltar D',lambda x:x.le(21,0))
        for x in(o,n):x.le(9,0)
    n.modo(8,3,20);o.modo(8,3,20);n.rec(8,2,3,200,0,150,0)
    tab('tap/hold: apertar',lambda x:x.le(8,300));tab('tap/hold decidindo: tique de 5 ms',lambda x:x.chama(x.tempo_),lambda x:x.w(A.TIQUE,1));tab('tap/hold: soltar',lambda x:x.le(8,0))
