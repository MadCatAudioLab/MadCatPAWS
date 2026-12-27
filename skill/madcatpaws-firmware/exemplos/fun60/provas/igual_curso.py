# pelo curso das teclas: mesmas funcoes, na mesma leitura, com par, MT, DKS e TGL de fabrica, com e sem RT, sem opcoes nossas
from lab import *
PAR={'2307':('2307_v306','ultra_v4'),'2304':('2304_v309','pro_v4')}
for m in quais(*PAR):
    of,no=PAR[m]
    d=0;tot=0;rd=set();fim=0x13800 if m=='2307' else 0xb600
    for sem in range(12):
        r=random.Random(sem);x=[P(of),P(no)];ks=[9,21,14,8,20,15,22,27]
        ms=[7,7,0,3,3,2,4,5]
        for p in x:
            for k,mm in zip(ks,ms):p.modo(k,mm|(0x80 if sem&1 else 0),5);p.put(k,'0000e100' if mm==3 else '00000400')
            for k in(8,20):p.put(k,'00001400',1)
            p.par(9,21);p.pega()
            for k in ks:
                for off in(0x276,0x372):p.w(p.A.TECLAS+off+k*2,struct.pack('<H',30))
        for i in range(700):
            k=r.choice(ks);v=r.choice([0,0,40,90,150,200,260,300,320,340]);dt=r.choice([0,1,1,2,8]);L=[]
            for p in x:p.dp[k]=v;p.roda(dt);L.append(p.pega())
            tot+=1;d+=L[0]!=L[1]
            if i%50==0:
                a,b=[p.m_(0x20000000,fim) for p in x];rd|={hex(0x20000000+j) for j in range(fim) if a[j]!=b[j]}
    print(m,'passos',tot,'diferentes',d,'RAM diferente',sorted(rd)[:10],len(rd))
