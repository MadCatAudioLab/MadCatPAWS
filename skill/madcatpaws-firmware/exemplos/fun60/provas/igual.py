from lab import *
import sys
PAR={'2307':('2307_v306','ultra_v2',(6,5,0,1,2,3,4),0x13800),'2304':('2304_v309','pro_v2',(6,),0xb600)}
for m in quais('2304','2307'):
    of,no,modos,fim=PAR[m];o,n=Lab(of),Lab(no);r=random.Random(7);A=o.A;MO=0x2000849c if m=='2307' else 0x20000468
    RM=lambda x:x.m_(0x20000000,fim)
    print(m,'RAM diferente ao ligar',sum(a!=b for a,b in zip(RM(o),RM(n))))
    FN=65 if m=='2307' else 71;dif=[];rd=set();tot=0
    for modo in modos:
      for sis in(0,1):
        for x in(o,n):
            x.w(MO+0x1a,modo);x.w(MO+4,0);x.w(A.PERFIL+4,sis<<1);x.w(A.PERFIL+5,0);x.w(A.FN,x.b(A.FN)&~2)
        ab=set()
        for i in range(700 if m=='2307' else 2500):
            k=r.randrange(84) if r.random()>.25 else FN
            if len(ab)>5 or k in ab:k=r.choice(sorted(ab)) if ab else k
            p=0 if k in ab else 1;a=o.ev(k,p);b=n.ev(k,p);tot+=1;(ab.add if p else ab.discard)(k)
            if a!=b:dif.append((modo,sis,k,p,a,b))
            x,y=RM(o),RM(n)
            if x!=y:rd|={hex(0x20000000+j) for j in range(fim) if x[j]!=y[j]}
            if o.b(MO+0x1a)!=modo:
                for x in(o,n):x.w(MO+0x1a,modo);x.w(MO+4,0);x.w(MO+0x1c,0)
        for k in sorted(ab):
            if o.ev(k,0)!=n.ev(k,0):dif.append(('fim',k))
    print('  eventos',tot,'funcoes diferentes',len(dif),dif[:3],'RAM diferente',sorted(rd)[:8],len(rd))
