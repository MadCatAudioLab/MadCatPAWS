"""SOCD e RS: python3 pares.py v4.bin"""
from novos import *
import random
D_=7;P5=lambda k:POS[k][0]<<5|POS[k][1];I=lambda k:POS[k][0]*21+POS[k][1]
O=lambda m,ka=A,kd=D_:(44,[1,A,D_]+w(ka)+w(kd)+[1,m]);RS=(45,[1,A,D_,D_,A])
def tl(k,ev,fim):return [(t,x) for t,*x in txt(k.roda(ev,fim))]
def curso(k,c,v):k.w(0x20003c9a+2*I(c),bytes(w(v)));k.w(0x20004c7c+0xfc*2+2*I(c),bytes(w(v>>4)))
T1=[(100,A,1),(200,D_,1),(300,D_,0),(400,A,0)]
if __name__=='__main__':
    for n,b in(('oficial',OF),('nova',PA)):
        k=novo([O(0)],b);print(n,'campos',[hex(k.r32(0x20004c7c+0xfc*j+2*I(A))&0xffff) for j in range(4)],'modo',k.r(0x20004a04+I(A),1)[0]);print('  SOCD ultima',tl(k,T1,500))
    esp={0:['a','d','a','-'],1:['a','-'],2:['a','d','a','-'],3:['a','-','a','-']}
    for m in range(4):ok(f'SOCD modo {m}',r([O(m)],T1,500),esp[m])
    k=novo([O(0)]);ok('sem espera e sem vazio',[x[0] for x in tl(k,T1,500)],[100,200,300,400])
    ok('funcoes escolhidas para o par',r([O(0,0x50,0x4f)],T1,500),['0x50','0x4f','0x50','-'])
    ok('Combine numa delas',r([O(0,A,0x6106)],T1,500),['a','Ctrl+c','a','-'])
    ok('Combine no par, varias vezes',r([O(0,A,0x6106)],[(100+a,x,1) if not v else (100+a+15,x,0) for a in range(0,400,40) for x in(D_,) for v in(0,1)],600),['Ctrl+c','-']*10)
    ok('midia no par, varias vezes',r([O(0,A,0x10e9)],[(20,A,1)]+[(100+a+15*v,D_,1-v) for a in range(0,200,40) for v in(0,1)]+[(400,A,0)],600).count('consumo 0xe9'),5)
    for x,y in((A,D_),(D_,A)):ok('as duas na mesma leitura',len(set(r([O(0)],[(100,x,1),(100,y,1),(200,A,0),(200,D_,0)],300))),2)
    ok('Fn1 com funcao na tecla do par: o par nao atrapalha',r([O(0),F1,cam(A,1,0x4c)],[(50,D_,1),(80,CP,1),(100,A,1),(200,A,0),(220,CP,0),(250,D_,0)],300),['d','d+0x4c','0x4c+d','d','-'])
    ok('Shift sticky + par',r([O(0),aj(1,800|0x22<<16)],[(50,SH,1),(80,SH,0),(100,A,1),(200,D_,1),(300,D_,0),(400,A,0)],500)[-1],'-')
    bits={};
    for c in(A,D_):bits[I(c)>>5]=bits.get(I(c)>>5,0)|1<<(I(c)&31)
    BF=[(60,[1,0x80+22+n]+list(struct.pack('<I',v))) for n,v in bits.items()]
    def fundo(m,seq_,b=None):
        k=novo([O(m&3)]+(BF if m&16 else []),b);o=[]
        for a,(ca,cd,ev) in enumerate(seq_):curso(k,A,ca);curso2(k,D_,cd);o+=[frozenset(x[1].split('+')) for x in txt(k.roda([(a*50+1,c,v) for c,v in ev],a*50+50,ini=a*50))]
        return [x for i,x in enumerate(o) if not i or x!=o[i-1]]
    curso=curso2=lambda k,c,v:k.w(0x20003c9a+2*I(c),bytes(w(v))) # no SOCD o campo 11 e a funcao da segunda tecla
    SF=[(3400,0,[(A,1)]),(3400,2100,[(D_,1)]),(3400,3360,[]),(3400,3300,[]),(3400,3400,[]),(3400,3400,[(D_,0)]),(0,0,[(A,0)])];f=lambda *l:[frozenset(x) for x in l]
    ok('fundo, ultima vence',fundo(16,SF),f('a','d','ad','d','ad','a','-'));ok('fundo, primeira',fundo(17,SF),f('a','ad','a','ad','a','-'));ok('fundo, segunda',fundo(18,SF),f('a','d','ad','d','ad','a','-'));ok('fundo, nenhuma',fundo(19,SF),f('a','-','ad','-','ad','a','-'))
    ok('sem a opcao, o fundo nao muda nada',fundo(0,SF),f('a','d','a','-'))
    k=novo([O(0)]+BF);k.chama(0x1328a,1);fl=k.r(0x8020000,0x20000);j=Tec(PA,fl);ok('religar guarda a opcao',[j.le(60,[0,q[1][1],0,0,0,0])[1][2:6] for q in BF],[q[1][2:] for q in BF])
    ok('voltar ao oficial: o par continua funcionando',seq(Tec(OF,fl).roda([(300+t,c,v) for t,c,v in T1],900))[:2],['a','-'])
    def curso(k,c,v):k.w(0x20003c9a+2*I(c),bytes(w(v)));k.w(0x20004c7c+0xfc*2+2*I(c),bytes(w(v>>4)))
    # sorteio contra um modelo
    for m in range(4):
        random.seed(m);ev=[];t=20;on=set()
        for _ in range(600):
            t+=random.choice([2,3,7,30]);x=random.choice([A,D_,B_]);ev.append((t,x,0 if x in on else 1));on^={x}
        for i,x in enumerate(list(on)):ev.append((t+10+5*i,x,0))
        k=novo([O(m)]);got=[(a,frozenset(z for z in x[0].split('+') if z!='-')) for a,x in tl(k,ev,t+60)]
        got=[x for i,x in enumerate(got) if not i or x[1]!=got[i-1][1]]
        q=[];cur=set();ult=None;last=frozenset()
        for a,x,v in sorted(ev,key=lambda z:z[0]):
            if v:cur|={x};ult=x if x!=B_ else ult
            else:cur-={x};ult=({A,D_}-{x}&cur or {None}).copy().pop() if x!=B_ else ult
            s=set(cur)
            if A in s and D_ in s:s-={0:{A,D_}-{ult},1:{D_},2:{A},3:{A,D_}}[m]
            z=frozenset({A:'a',D_:'d',B_:'b'}[i] for i in s)
            if z!=last:q.append((a,z));last=z
        ok(f'sorteio SOCD modo {m}: {len(q)} relatorios no mesmo ms',got==q,True)
        if got!=q:print(next((i,x,y,[e for e in ev if abs(e[0]-x[0])<12]) for i,(x,y) in enumerate(zip(got,q)) if x!=y))
    # RS
    def rs(b,seqc):
        k=novo([RS],b);curso(k,A,2300);k.log=[];o=[]
        k.w32(0,0) if 0 else None
        for a,(ca,cd,ev) in enumerate(seqc):
            curso(k,A,ca);curso(k,D_,cd);o+=[(t,*x[1:]) for t,*x in [(z[0],*z) for z in txt(k.roda([(a*50+1,c,v) for c,v in ev],a*50+50,ini=a*50))]]
        return [x for i,x in enumerate([z[1] for z in o]) if not i or x!=[z[1] for z in o][i-1]]
    S=[(2300,0,[(A,1)]),(2300,2100,[(D_,1)]),(2300,2600,[]),(2600,2600,[]),(2610,2600,[]),(2640,2600,[]),(2700,2600,[]),(3400,3400,[]),(3400,2000,[]),(3400,0,[(D_,0)]),(0,0,[(A,0)])]
    print('RS oficial',rs(OF,S));ok('RS: troca no meio do curso, empate mantem, fundo vale as duas',rs(PA,S),['a','d','a','a+d','a','-'])
    # custo
    def custo(b,prep,ts):
        k=novo([q for q in prep if b is not OF or q[0]!=60],b);k.roda([(5,x,1) for x in ts],40);i=(u32*6)()
        for x in ts:curso(k,x,2300)
        n=0
        for _ in range(20):X.info(k.c,i);a=i[4];k.t+=1;k.w32(k.gp-0x754,0) if 0 else None;k.volta();X.info(k.c,i);n+=i[4]-a
        return n//20
    for n,p_ in(('SOCD',[O(0)]),('SOCD com fundo',[O(0)]+BF),('RS',[RS])):print('instrucoes por volta,',n,{q:[custo(b,p_,ts) for b in(OF,PA)] for q,ts in(('soltas',[]),('A',[A]),('A e D',[A,D_]))},'(oficial, nova)')
    print('FALHAS',testar.falhas if 'testar' in globals() else __import__('testar').falhas)
