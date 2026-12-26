"""python3 igual.py antes.bin depois.bin [sorteios]: mesmos relatorios, no mesmo ms, com todas as funcoes ligadas, e a mesma RAM no fim"""
import sys,random;A_,B_2,N=open(sys.argv[1],'rb').read(),open(sys.argv[2],'rb').read(),int(sys.argv[3]);S0=int(sys.argv[4]) if len(sys.argv)>4 else 0;sys.argv=['x',sys.argv[2]]
import re
s=open('pesado.py').read();i=s.index("if __name__");exec(s[:i],globals())
j=s.index("    TD=[");t=s[j:s.index("    pres=[]",j)];exec('\n'.join(l[4:] for l in t.split('\n')),globals())
tot=0;dif=0
for z in range(S0,S0+N):
    r=random.Random(5000+z);base=[TD,AV,AV+[cam(CT,0,0xf002),aj(1,300|0xff<<16)],TD+[aj(3,0)]][z%4]
    ev,fim=sorteia(r,250,TODAS+[CP,CT,0xe2,E_,0x2c],(0,[3,40,12,90][z//4%4]));x=novo(base,A_);y=novo(base,B_2)
    # curso ao vivo sorteado: RS e fundo dependem dele
    for q in(x,y):
        rr=random.Random(z);[q.w(0x20003c9a+2*(l*21+c),struct.pack('<H',rr.choice((900,1500,2500,3000,3390)))) for l in range(1,6) for c in range(14)]
    la,lb=x.roda(ev,fim+800),y.roda(ev,fim+800);tot+=len(ev)
    ra,rb=[bytes(q.r(0x20000000,0x7640))+bytes(q.r(0x20007640,440)) for q in(x,y)]
    d=[hex(0x20000000+i) for i in range(len(ra)) if ra[i]!=rb[i]]
    if la!=lb or d:
        dif+=1;i=next((i for i in range(min(len(la),len(lb))) if la[i]!=lb[i]),-1);print('DIFERENTE',z,len(la),len(lb),i,txt(la[max(0,i-1):i+2]) if i>=0 else '',txt(lb[max(0,i-1):i+2]) if i>=0 else '',d[:12],len(d))
        if dif>4:break
print('eventos',tot,'sorteios diferentes',dif,'pilha',x.pilha,y.pilha)
