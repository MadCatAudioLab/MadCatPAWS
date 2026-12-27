from lab import *
import collections
OFI={'pro_v5':'2304_v309','ultra_v5':'2307_v306'}
A_,D_,T_=9,21,15 # A, D, terceira
CA,CD,CT='00000400','00000700','00001600'
NOME={0:'ultima',1:'prioridade A',2:'prioridade D',3:'neutro',4:'RS'}
def mm(p,k):
    t=p.b(p.A.TECLAS+0x2cbd+k);return struct.unpack('<H',p.m_(p.A.CURVAS+t*4096+0xffc,2))[0]-struct.unpack('<H',p.m_(p.A.TECLAS+0x1626+k*2,2))[0]
tot=err=0;ex=[]
for no in quais('pro_v5','ultra_v5'):
    p=P(no);o=P(OFI[no]);A=p.A;mx=mm(p,A_);print(no,'curso total',mx,'unidades')
    for modo in range(5):
      for fundo in(0,1):
        p.rec(A_,1,D_,modo,fundo,5,0)
        for rt in(0,1):
          for terceira in(0,1):
            r=random.Random(modo*100+fundo*10+rt+terceira*1000)
            for x,m in((p,7),(o,0)):
                x.dp.clear();x.at.clear()
                for k,c in((A_,CA),(D_,CD),(T_,CT)):
                    x.modo(k,(m if k!=T_ else 0)|(0x80 if rt else 0));x.put(k,c)
                    for off in(0x276,0x372):x.w(A.TECLAS+off+k*2,struct.pack('<H',25))
                x.par(A_,D_)
                for k in(A_,D_,T_):x.dp[k]=0
                x.roda(3);x.pega()
            sai=set();vez=None;ja=False;d={A_:0,D_:0,T_:0};ant={A_:0,D_:0};seq=0
            for i in range(750 if not terceira else 400):
                k=r.choice((A_,D_)+((T_,) if terceira else ()));q=r.random()
                if q<.45:nv=r.choice([0,mx,mx,mx-3,int(mx*.99)])
                elif q<.7:nv=max(0,min(mx,d[k]+r.randint(-60,60)))
                elif q<.8 and k!=T_:nv=max(0,min(mx,d[A_ if k==D_ else D_]+r.randint(-8,8)))
                else:nv=r.randint(0,mx)
                muda=[(k,nv)]
                if r.random()<.25 and k!=T_:muda.append((A_ if k==D_ else D_,r.choice([0,mx,r.randint(0,mx)])))
                muda.sort()
                for k,nv in muda: # uma tecla lida de cada vez, na ordem das colunas
                    nv=0 if nv<20 else nv;d[k]=nv;o.le(k,nv);p.le(k,nv)
                    f={z:o.b(A.BAIXO+z//6)>>z%6&1 for z in(A_,D_)}
                    if k!=T_ and f!=ant or modo==4 or fundo:
                        if k!=T_:
                            ou=A_ if k==D_ else D_
                            if f[k] and not ant[k] and not(modo==4 and f[ou]):vez=k
                            if not f[k] and ant[k]:vez=ou
                            if f[A_] and f[D_] and modo==4:
                                if d[k]>d[ou]+5:vez=k
                                elif d[ou]>d[k]+5:vez=ou
                    ant=f
                    if f[A_] and f[D_]:
                        q={0:{vez},4:{vez},1:{A_},2:{D_},3:set()}[modo]
                        if fundo:
                            lim=(lambda z:d[z]*25>=mm(p,z)*24) if ja else (lambda z:d[z]*50>=mm(p,z)*49)
                            ja=lim(A_) and lim(D_)
                            if ja:q={A_,D_}
                    else:q={z for z in(A_,D_) if f[z]};ja=False
                    ev=[e for e in p.pega() if e[0] in(CA,CD)];o.pega()
                    for c,s in ev:
                        z=A_ if c==CA else D_
                        if (z in sai)==bool(s):err+=1;ex.append((no,modo,'repetido',c,s))
                        (sai.add if s else sai.discard)(z)
                    if len(ev)==2 and ev[0][1]>ev[1][1]:err+=1;ex.append((no,modo,'apertou antes de soltar',ev))
                    tot+=1
                    if sai!=q:err+=1;ex.append((no,NOME[modo],fundo,rt,i,k,d.copy(),'saiu',sai,'quer',q));sai=set(q)
                if i%7==0:p.tick();o.tick();p.pega();o.pega()
            for k in d:p.le(k,0);o.le(k,0)
            for c,s in p.pega():
                if c in(CA,CD):(sai.add if s else sai.discard)(A_ if c==CA else D_)
            if sai or any(p.m_(A.BAIXO,84)):err+=1;ex.append((no,modo,'preso no fim',sai))
print('SOCD e RS: leituras',tot,'erros',err);[print(' ',e) for e in ex[:8]]
