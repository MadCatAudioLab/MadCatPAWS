"""Rapid Trigger continuo (modo 2) e normal (modo 3): python3 rt.py saida.bin. Pelo valor do sensor, na rotina de leitura do firmware."""
import sys;AQ=sys.argv[1:];sys.argv=['x',AQ[0]]
from sensor import *
F=0
def ok(n,a,b=True):
    global F;F+=a!=b;print('ok   ' if a==b else 'FALHA',n,'' if a==b else str((a,b))[:400],flush=True)
KS=[l*21+c for l,c in MP_];N=open(AQ[0],'rb').read()
def cena(b,modo,pontos,at=1500,rt=300,sig=0,v=10,semente=1):
    """leva todas as teclas por estas alturas; devolve o que a primeira fez e se todas fizeram a mesma quantidade de trocas"""
    g=random.Random(semente);s=Se(b,modo<<4,at=at,rt=rt);y=0
    for _ in range(300):s.passo({k:2500+g.gauss(0,sig) for k in KS})
    o={k:[] for k in KS};e={k:0 for k in KS}
    for alvo in pontos:
        while y!=alvo:
            y+=max(-v,min(v,alvo-y));x=inv(y,2500,1000);s.passo({k:x+g.gauss(0,sig) for k in KS})
            for k in KS:
                q=s.bit(k)&1
                if q!=e[k]:e[k]=q;o[k].append(('+' if q else '-',y))
        for _ in range(60):
            s.passo({k:x+g.gauss(0,sig) for k in KS})
            for k in KS:
                q=s.bit(k)&1
                if q!=e[k]:e[k]=q;o[k].append(('+' if q else '-',y))
    return o
def perto(o,quis,tol=45):return len(o)==len(quis) and all(a[0]==b[0] and abs(a[1]-b[1])<=tol for a,b in zip(o,quis))
def um(n,o,quis,tol=45):
    r=[k for k in KS if not perto(o[k],quis,tol)];ok(f'{n}: {o[KS[0]]}',[(k,o[k]) for k in r][:2],[])
if __name__=='__main__':
    P=[2500,500,2200,0]
    um('continuo: sobe ate 0,5 mm e reaciona em 0,8',cena(N,2,P),[('+',1500),('-',2200),('+',800),('-',1900)])
    um('normal: sobe ate 0,5 mm e so reaciona em 1,5',cena(N,3,P),[('+',1500),('-',2200),('+',1500),('-',1900)])
    Q=[3000,2000,3000,0]
    for m in(2,3):um(f'modo {m}, abaixo do ponto o RT vale igual',cena(N,m,Q),[('+',1500),('-',2700),('+',2300),('-',2700)])
    um('normal: aciona por pouco e sobe: solta acima do ponto, sem esperar a sensibilidade',cena(N,3,[1600,0],rt=600),[('+',1500),('-',1465)])
    um('continuo na mesma cena: espera a sensibilidade',cena(N,2,[1600,0],rt=600),[('+',1500),('-',1000)])
    for at,rt in((200,100),(100,50),(400,10),(3000,200),(800,1000)):
        cam_=[min(3350,at+rt+300),max(0,at-90),min(3350,at+150),0];o=cena(N,3,cam_,at,rt);c=cena(N,1,cam_,at,rt);x=o[KS[0]];d,q=[[y for s_,y in z[KS[0]] if s_=='+'] for z in(o,c)] # o ponto e sempre o de uma tecla comum no mesmo caminho
        ok(f'normal, ponto {at} e RT {rt}: aciona onde a tecla comum aciona: {x}',(len(d),d[0],abs(d[-1]-q[-1])<=45 and abs(d[-1]-at)<=160),(2,q[0],True))
    # tudo solto no fim, com ruido, e nenhuma troca a mais passando devagar pelo ponto ou parada em cima dele
    for sig in(1.5,3):
        for m in(2,3):
            o=cena(N,m,[1500,1700,1480,1460,1700,0],sig=sig,v=2);c=cena(N,1,[1500,1700,1480,1460,1700,0],sig=sig,v=2);mx=max(len(v) for v in o.values());print(f'  ruido {sig}, modo {m}: ate {mx} trocas; tecla comum, ate',max(len(v) for v in c.values()));ok(f'ruido {sig}, modo {m}: tudo solto no fim',all(len(v)%2==0 for v in o.values()))
    R=random.Random(4);pr=[]
    for i in range(12):
        o=cena(N,3,[R.randrange(0,3400) for _ in range(25)]+[0],R.choice((100,300,1200,2500)),R.choice((10,100,300,900)),1.5,R.choice((8,60,400)),i);pr+=[k for k in KS if len(o[k])%2]
    ok('normal: 12 passeios sorteados com ruido, nada preso',pr,[])
    a,b=cena(OF,3,P),cena(OF,1,P);ok('no firmware oficial, o modo 3 e uma tecla comum, no mesmo ponto',a,b)
    s=Se(N);s.manda(pac(35,[1,A,8,0x30,0]));ok('o modo 3 e gravado e lido pelo comando 35',s.le(35,[0,A,8,0,0])[1][:5],[0,A,8,0x30,0])
    for c,d,nn in((36,[1,A]+w(5)+w(6)+[20],3),(40,[1,A]+w(5),5)):
        s.manda(pac(c,d));ok(f'funcao avancada {nn} nao apaga o modo 3',s.le(35,[0,A,8,0,0])[1][3]&0x3f,0x30|nn)
    print('FALHAS',F)
