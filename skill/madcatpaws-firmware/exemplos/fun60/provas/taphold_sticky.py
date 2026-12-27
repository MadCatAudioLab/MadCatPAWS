from lab import *
Lab.semradio=True
OFI={'pro_v5':'2304_v309','ultra_v5':'2307_v306'}
C,LS,RS_,A_,B_,D_,Q=3,4,70,9,33,21,8
def roda(no):
    bm=[0,0]
    def ok(n,v,c):
        bm[v!=c]+=1
        if v!=c:print('FALHA',n,f'\n   veio {v}\n   quer {c}')
    p=P(no)
    def th(k,toque,segura,op=0,seg=200,esp=150,duplo=None):
        p.modo(k,3,20);p.put(k,segura);p.put(k,toque,1);p.put(k,duplo or '00000000',2);p.rec(k,2,op|(2 if duplo else 0),seg&255,seg>>8,esp&255,esp>>8)
    def bx(k):p.dp[k]=300;p.le(k,300)
    def cx(k):p.dp[k]=0;p.le(k,0)
    ms=lambda n:p.roda(n//5)
    pg=p.pega
    P_,F_='0000e100','00e12600' # Shift, "("
    CO,LB='00002f00','00000400'
    letra=lambda k,h:(p.modo(k,0),p.put(k,h))
    letra(A_,'00000400');letra(B_,'00000500')
    a,b_='00000400','00000500'
    # 1 toque, segurar, limite
    th(C,'00003900','0a010000');p.fnm(0,A_,'00002000')
    bx(C);ms(50);ok('nada antes de decidir',pg(),[]);cx(C);ok('toque sai ao soltar',pg(),[('00003900',1)]);ms(10);ok('e solta depois do relatorio',pg(),[('00003900',0)])
    bx(C);ms(195);ok('195 ms ainda nao',pg(),[]);ms(10);ok('200 ms segura',pg(),[('0a010000',1)]);bx(A_);cx(A_);ok('Caps segura = Fn1',pg(),[('00002000',1),('00002000',0)]);cx(C);ok('solta a Fn',pg(),[('0a010000',0)]);bx(A_);cx(A_);ok('volta',pg(),[(a,1),(a,0)]);ms(50)
    # 2 "(" no Shift, com Shift segurando
    th(LS,F_,P_);bx(LS);ms(40);cx(LS);ms(20);ok('( no toque do Shift',pg(),[(F_,1),(F_,0)])
    bx(LS);ms(60);bx(A_);ms(20);cx(A_);ms(10);cx(LS);ms(20);ok('sem a opcao: letra e depois (',pg(),[(a,1),(a,0),(F_,1),(F_,0)])
    th(LS,F_,P_,1);bx(LS);ms(60);bx(A_);ok('com a opcao: Shift primeiro, letra espera',pg(),[(P_,1)]);ms(10);ok('  a letra vem logo atras',pg(),[(a,1)]);cx(A_);cx(LS);ms(20);ok('  solta na ordem',pg(),[(a,0),(P_,0)])
    bx(LS);ms(10);bx(A_);ms(0);cx(A_);bx(B_);cx(LS);cx(B_);ms(60);ok('rapido: tudo na ordem',pg(),[(P_,1),(a,1),(a,0),(b_,1),(P_,0),(b_,0)])
    # fila com relatorio preso: ninguem sai antes de o anterior ir embora
    bx(LS);ms(10);bx(A_);p.w(p.A.FILA,p.b(p.A.FILA)|0x20);pg();[p.tick(False) for _ in range(5)];ok('espera o relatorio anterior',pg(),[]);p.w(p.A.FILA,p.b(p.A.FILA)&~0x20);p.tick();ok('  e sai',pg(),[(a,1)]);cx(A_);cx(LS);ms(40);pg()
    # 3 toque duplo
    th(LS,F_,P_,0,200,150,CO);tp=lambda k,t=40:(bx(k),ms(t),cx(k))
    tp(LS);ok('duplo: toque espera',pg(),[]);ms(155);ok('  e sai',pg(),[(F_,1),(F_,0)])
    tp(LS);ms(50);bx(LS);ok('duplo na hora',pg(),[(CO,1)]);ms(500);ok('duplo segura',pg(),[]);cx(LS);ok('duplo solta',pg(),[(CO,0)])
    tp(LS);ms(50);bx(A_);ok('outra tecla no meio: o toque sai antes',pg(),[(F_,1)]);cx(A_);ms(40);ok('  na ordem',pg(),[(F_,0),(a,1),(a,0)])
    tp(LS);ms(145);bx(LS);ok('duplo no limite, 145 ms',pg(),[(CO,1)]);cx(LS);pg();tp(LS);ms(150);tp(LS);ms(200);ok('devagar: dois toques',[x for x in pg() if x[1]],[(F_,1),(F_,1)])
    bx(LS);ms(250);ok('com duplo, segurar continua',pg(),[(P_,1)]);cx(LS);ok(' ',pg(),[(P_,0)])
    # 4 qualquer funcao
    for nome,h in(('macro','09000000'),('perfil 2','08000401'),('midia','0300e200'),('luz','0d010000'),('conexao','0e000100'),('mouse','0100f000'),('Fn2 one-shot','0a010201'),('Fn1 toggle','0a010002')):
        for onde in(0,1,2):
            if h.startswith('0800') and onde==0:pass
            th(LS,h if onde==0 else F_,h if onde==1 else P_,0,200,150,h if onde==2 else None)
            if onde==0:tp(LS)
            elif onde==1:bx(LS);ms(210);cx(LS)
            else:tp(LS);ms(20);tp(LS)
            ms(60);v=[x for x in pg() if x[0]==h];ok(f'{nome} no {["toque","segurar","duplo"][onde]}',v,[(h,1),(h,0)])
            if h.startswith('0a01') and h.endswith('02'):
                if onde==1:bx(LS);ms(210);cx(LS)
                elif onde==2:tp(LS);ms(20);tp(LS)
                else:tp(LS)
            ms(60);n=p.man(0xd7,0);p.man(4,0,v=60);p.passos(400);p.modo(LS,3,20);letra(A_,a);letra(B_,b_);pg()
    # 5 segurar vazio repete o toque; sem registro = MT de fabrica
    th(LS,a,'00000000');bx(LS);ms(250);ok('sem segurar: repete a do toque',pg(),[(a,1)]);cx(LS);ms(10);ok(' ',pg(),[(a,0)])
    # 6 dois tap/hold ao mesmo tempo
    th(LS,F_,P_,1);th(RS_,'00e12700','0000e500',1);bx(LS);ms(20);bx(RS_);ms(20);cx(RS_);ms(20);cx(LS);ms(20);ok('dois juntos: o primeiro vira Shift e o segundo toca',pg(),[(P_,1),('00e12700',1),('00e12700',0),(P_,0)])
    # 7 par e tap/hold
    p.modo(A_,7);p.modo(D_,7);p.put(D_,'00000700');p.par(A_,D_);p.rec(A_,1,D_,3,0,0,0);th(LS,F_,P_,1);bx(LS);ms(20);bx(A_);ms(20);bx(D_);ms(20);cx(D_);ms(5);cx(A_);cx(LS);ms(30);ok('Shift do tap/hold com o par neutro',pg(),[(P_,1),(a,1),(a,0),(a,1),(a,0),(P_,0)])
    # 8 Fn de fabrica, perfil e conexao no meio
    FN=65 if p.m=='2307' else 71;letra(A_,a);p.put(FN,'0a010000')
    th(LS,F_,P_);bx(LS);ms(210);pg();bx(FN);ms(20);p.le(LS,280);p.dp[LS]=280;ms(20);ok('Fn de fabrica nao solta o Shift seguro',[x for x in pg() if x[0]!='0a010000'],[]);cx(FN);ms(20);cx(LS);ms(20);ok('  solta no fim',[x for x in pg() if x[0]!='0a010000'],[(P_,0)])
    bx(LS);ms(210);bx(FN);ms(20);cx(LS);ms(20);cx(FN);ms(20);ok('  soltar com a Fn segura',[x for x in pg() if x[0]!='0a010000'],[(P_,1),(P_,0)])
    bx(LS);ms(210);p.man(4,1,v=60);ms(20);cx(LS);ms(30);v=pg();ok('trocar de perfil segurando nao prende',(sum(1 if s else -1 for c,s in v),any(p.m_(p.A.BAIXO,84))),(0,False));p.man(4,0,v=60)
    letra(A_,a);letra(B_,b_)
    # ---- sticky
    p.modo(LS,0);p.modo(RS_,0);p.put(LS,P_);p.put(RS_,'0000e500');CT,ct=5,'0000e000';letra(CT,ct)
    pg();tp(LS);ms(20);bx(A_);cx(A_);ms(20);ok('sticky desligado: Shift comum',pg(),[(P_,1),(P_,0),(a,1),(a,0)])
    p.rec(126,0x03,0,800&255,800>>8)
    N0='00000000'
    def lim(v):return [x for x in v if x[0]!=N0]
    tp(LS);ok('toque do Shift nao solta',lim(pg()),[(P_,1)]);ms(50);bx(A_);ok('vale na proxima letra',lim(pg()),[(a,1)]);ms(10);ok('  e sai depois dela',lim(pg()),[(P_,0)]);cx(A_);bx(B_);cx(B_);ok('  a seguinte e minuscula',lim(pg()),[(a,0),(b_,1),(b_,0)])
    tp(LS);bx(A_);bx(B_);cx(A_);cx(B_);ms(60);ok('letras coladas: so a primeira',lim(pg()),[(P_,1),(a,1),(P_,0),(b_,1),(a,0),(b_,0)])
    bx(LS);ms(50);bx(A_);cx(A_);bx(B_);cx(B_);cx(LS);ok('segurar = Shift comum',lim(pg()),[(P_,1),(a,1),(a,0),(b_,1),(b_,0),(P_,0)])
    tp(LS);ms(700);ok('dura o tempo escolhido',lim(pg()),[(P_,1)]);ms(100);ok('  e acaba sozinho',lim(pg()),[(P_,0)])
    bx(LS);ms(900);cx(LS);ok('segurado alem do tempo solta normal',lim(pg()),[(P_,1),(P_,0)])
    tp(LS);tp(CT);ms(10);bx(A_);cx(A_);ms(20);ok('Shift e Ctrl juntos',lim(pg()),[(P_,1),(ct,1),(a,1),(P_,0),(ct,0),(a,0)] if 0 else lim([(P_,1),(ct,1),(a,1),(ct,0),(P_,0),(a,0)]))
    tp(RS_);ok('modificador nao escolhido: comum',lim(pg()),[('0000e500',1),('0000e500',0)])
    p.put(C,'0a010001');p.modo(C,0);tp(LS);bx(C);ms(20);cx(C);ms(20);bx(A_);cx(A_);ms(20);bx(A_);cx(A_);ok('Shift + Fn1 one-shot + letra',[x for x in lim(pg()) if x[0][:4]!='0a01'],[(P_,1),('00002000',1),(P_,0),('00002000',0),(a,1),(a,0)])
    bx(C);ms(20);cx(C);tp(LS);bx(A_);cx(A_);ms(20);ok('Fn1 one-shot + Shift + letra',[x for x in lim(pg()) if x[0][:4]!='0a01'],[(P_,1),('00002000',1),(P_,0),('00002000',0)])
    th(C,'00003900','0a010000');tp(LS);tp(C);ms(30);ok('sticky + toque do tap/hold',lim(pg()),[(P_,1),('00003900',1),(P_,0),('00003900',0)])
    tp(LS);p.man(4,1,v=60);ms(20);ok('trocar de perfil solta o preso',[x for x in lim(pg()) if x[0]==P_],[(P_,1),(P_,0)]);p.man(4,0,v=60);ms(20);pg()
    p.modo(LS,0);p.put(LS,P_);tp(LS);p.rec(126,0,0,0,0);ms(20);ok('desligar o sticky solta',lim(pg())[-1:],[(P_,0)])
    print(no,'tap/hold e sticky: certos',bm[0],'errados',bm[1])
for no in quais('pro_v5','ultra_v5'):roda(no)
