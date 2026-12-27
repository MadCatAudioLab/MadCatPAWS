from lab import *
Lab.semradio=True
Q,W_,C,q=8,14,3,'00001400'
def roda(NO,OF):
    bm=[0,0]
    def ok(n,v,c):
        bm[v!=c]+=1
        if v!=c:print('FALHA',n,f'\n   veio {v}\n   quer {c}')
    novo=lambda fw=NO:P(fw)
    def dig(p,k,n=3):p.ap(k,n);p.so(k,3);return [c for c,s in p.pega() if s and not c.startswith('0a01')]
    def mt(p,k,toque,segura):p.modo(k,3,20);p.put(k,segura);p.put(k,toque,1)
    for rec in(0,1): # 0 = MT de fabrica, 1 = o nosso tap/hold
        def mt(p,k,toque,segura,rec=rec):
            p.modo(k,3,20);p.put(k,segura);p.put(k,toque,1)
            if rec:p.rec(k,2,0,200,0,0,0)
        T_=f'[{"nosso" if rec else "fabrica"}] '
        for cod,nome,f in(('0a010000','Fn de fabrica',0),('0a010100','Fn1',0),('0a010200','Fn2',1)):
            p=novo();mt(p,C,'00002900',cod);p.fnm(f,Q,'00001e00');ok(T_+f'{nome} no segurar: toque',dig(p,C),['00002900'])
            p.ap(C,60);p.pega();ok(T_+'  segurando',[dig(p,Q),dig(p,Q)],[['00001e00']]*2);p.so(C,4);ok(T_+'  soltou',dig(p,Q),[q])
        p=novo();mt(p,C,'0a010201','0000e000');p.fnm(1,Q,'00001e00');dig(p,C);ok(T_+'one-shot no toque',[dig(p,Q),dig(p,Q)],[['00001e00'],[q]])
        p.ap(C,60);x=p.pega();p.so(C,3);ok(T_+'  e Ctrl no segurar',x+p.pega(),[('0000e000',1),('0000e000',0)])
        p=novo();mt(p,C,'0a010202','0000e000');p.fnm(1,Q,'00001e00');p.fnm(1,C,'00000500');dig(p,C);r=dig(p,Q);dig(p,C);ok(T_+'toggle no toque',[r,dig(p,Q)],[['00001e00'],[q]])
        p=novo();mt(p,C,'00002900','0a010202');p.fnm(1,Q,'00001e00');p.ap(C,60);p.so(C,3);p.pega();r=dig(p,Q);t=dig(p,C);p.ap(C,60);p.so(C,3);p.pega();ok(T_+'toggle no segurar',[r,t,dig(p,Q)],[['00001e00'],['00002900'],[q]])
        p=novo();p.put(C,'0a010200');mt(p,Q,q,'0000e100');p.fnm(1,Q,'00001e00')
        p.ap(C);p.pega();p.ap(Q,1);ok(T_+'MT com funcao na Fn2 responde na hora',p.pega(),[('00001e00',1)]);p.so(Q);p.pega();p.so(C);p.pega();ok(T_+'  volta a ser MT',dig(p,Q),[q])
        p.ap(Q,60);ok(T_+'  segurar = Shift',p.pega(),[('0000e100',1)]);p.ap(C);ok(T_+'  Fn2 nao solta o Shift',[c for c in p.pega() if c[0]!='0a010200'],[]);ok(T_+'  Shift+Fn2+W',dig(p,W_),['00001a00']);p.so(Q);ok(T_+'  Shift solta',p.pega(),[('0000e100',0)])
        p.so(C,4);p.pega();mt(p,W_,'00001a00','0000e200');p.ap(C);p.pega();ok(T_+'MT sem funcao na Fn2 continua MT',dig(p,W_),['00001a00']);p.so(C)
    for m,n in((2,'DKS'),(4,'TGL'),(5,'modo 5'),(7,'SOCD')):
        p=novo();p.put(C,'0a010200');p.modo(Q,m);p.par(Q,W_) if m==7 else 0;p.fnm(1,Q,'00001e00');p.ap(C);p.pega();ok(f'{n} com funcao na Fn2',dig(p,Q),['00001e00']);p.so(C);p.pega()
        o=novo(OF);o.modo(Q,m);o.par(Q,W_) if m==7 else 0;ok('  fora da camada, igual ao oficial',(p.ap(Q,80),p.so(Q,10),p.pega())[2],(o.ap(Q,80),o.so(Q,10),o.pega())[2])
    if NO=='ultra_v3':
        p=novo();p.put(C,'0a010200');p.fnm(1,Q,'00001e00');p.ap(C);p.w(0x2000849c+0x1c,1);p.so(C);p.w(0x2000849c+0x1c,0);p.pega();ok('conexao trocada com Fn2 segura',dig(p,Q),[q])
    print(NO,'camadas com tecla avancada: certos',bm[0],'errados',bm[1])
for a,b in(('pro_v3','2304_v309'),('ultra_v3','2307_v306')):
    if quais(a):roda(a,b)
