"""Comparacao com o original e testes de memoria, pilha e custo: python3 pesado.py patch.bin"""
import sys,random,os;sys.argv=[sys.argv[0],sys.argv[1]]
from testar import *
import testar
Z=0x1d;X_=0x1b;V_=0x19;D_=7;E_=8;W_=0x1a;S1=0x16;G_=0xa;H_=0xb;J_=0xd;K_=0xe
AV=[(44,[1,A,D_]+w(A)+w(D_)+[1,0]),(36,[1,Q]+w(E_)+w(Q)+[12]),(37,[1,W_]+w(W_)+[20]),(38,[1,S1]+w(S1)+w(9)+w(0xc)+w(0x12)+[0x1f,2,0x30,0x84]+w(1500)+w(3000)),(39,[1,G_]+w(G_)+w(H_)+w(J_)+w(500)+w(1500)+w(2500)),(40,[1,H_]+w(J_)),(45,[1,J_,K_,K_,J_]),
  cam(Z,0,0x6106),cam(X_,0,0x10e9),cam(C_,0,0x7301),cam(V_,0,0x7306),cam(B_,0,0x6300),
  (32,[1]+w(0)+[4]+sum(([*w(c),*struct.pack('<I',((1 if s else 8)<<24)|20)] for c,s in((9,1),(9,0),(0xc,1),(0xc,0))),[])),(33,[1,0x2b]+w(0)+[4,1]+w(3)+w(30)+[0])]
TODAS=[A,D_,Q,W_,S1,G_,H_,J_,K_,Z,X_,C_,V_,B_,SH,0x2b,0x15,0x17,0x1c,0x2c]
def sorteia(rng,n,teclas,passo=(1,60)):
    ev=[];t=5;d=set()
    for _ in range(n):
        t+=rng.randint(*passo);k=rng.choice(teclas)
        if k in d:d.discard(k);ev.append((t,k,0))
        elif len(d)<5:d.add(k);ev.append((t,k,1))
    for k in d:t+=20;ev.append((t,k,0))
    return ev,t+400
if __name__=='__main__':
    AV0=AV;AV=[x for x in AV if x[0] not in(44,45)] # SOCD e RS mudaram de proposito na v4: ver pares.py
    tot=0
    for semente in range(int(os.environ.get("N1",60))):
        ev,fim=sorteia(random.Random(semente),200,TODAS);a=novo(AV,OF);b=novo(AV);la=a.roda(ev,fim);lb=b.roda(ev,fim);tot+=len(ev)
        if la!=lb:
            i=next((i for i in range(min(len(la),len(lb))) if la[i]!=lb[i]),min(len(la),len(lb)));ok(f'igual ao original, sorteio {semente}',txt(lb[i-2:i+3]),txt(la[i-2:i+3]));break
    else:ok(f'tudo desligado: igual ao original em {tot} eventos, {len(TODAS)} teclas com todas as funcoes',1,1)
    AV=AV0
    TD=[F1,cam(CT,0,0xf002),cam(0xe2,0,0xf013),cam(0x2c,0,0xf021),aj(1,300|0xff<<16),aj(17,1200|20<<16),aj(2,0x01ff0000),aj(3,0x0300ff00),aj(4,3|10<<8|10<<16|30<<24),aj(6,0xffffffff),aj(7,0xffffffff)]+AV[3:]+mt(A,0xf001,A,120,E1,100,1)+mt(D_,SH,D_,150,0,0,1)+mt(Q,0x10e9,E1,100,0x7301,80)+mt(SH,SH,E1,120,0x2f,100,1)+mt(E_,0x7305,0x6106,100,0xf003,120)+mt(0x1c,0xf002,0xf022,110,outra=1)+mt(0x17,E1,0xf011,110)
    for k_ in (A,D_,Q,W_,S1,Z,0x15,B_):
        for l,c in((1,0x4c),(2,0x6106),(3,0x10e9)):TD.append(cam(k_,l,random.Random(k_*l).choice([c,1,0x7302,0x3a,0xf317,E1,0xf109,0xf108,0xf012,0xf023])))
    pres=[];n=0;pilha=0;trocas=0
    for semente in range(int(os.environ.get("N2",120))):
        ev,fim=sorteia(random.Random(1000+semente),300,TODAS+[CP,CT,0xe2,E_,0x2c],(1,40));k=novo(TD);k.roda(ev,fim+800);n+=len(ev);u={}
        for t,a,b in k.log:u[a]=b
        est=k.r(0x20007640,252);trocas+=k.r(k.gp-0x6d8,1)[0]!=0
        if any(u.get(0x22,b'')) or any(u.get(0x41,b'\0\0\0')[1:]) or u.get(0x44,b'\0\0')[1] or any(est):pres.append((semente,{hex(a):b.hex() for a,b in u.items()},[(i,x) for i,x in enumerate(est) if x][:4]))
        pilha=max(pilha,k.pilha)
    ok(f'tudo ligado: nada preso em {n} eventos ({trocas} sessoes acabaram em outro perfil)',(len(pres),pres[:2]),(0,[]))
    a=novo(AV,OF);a.roda(*sorteia(random.Random(1),200,TODAS));print('pilha do laco: original',a.pilha,'novo',pilha,'(a da tarefa tem 1536)')
    k=novo(TD);k.chama(0x1328a,1)
    fl=k.r(0x8020000,0x20000);j=Tec(PA,fl);ix=([2,63+1,0,0,0,0],[0,1,0,0,0,0],[0,17,0,0,0,0],[0,2,0,0,0,0],[0,0x80+6,0,0,0,0]);ok('memoria: MT avancado e ajustes voltam depois de religar',[j.le(60,x)[1] for x in ix],[k.le(60,x)[1] for x in ix])
    o=Tec(OF,fl);ok('memoria: o firmware oficial le o que ficou',o.le(35,[0,CP,0,0,0,Z,0,0,0])[1][:9],[0,CP,0,1,0xf0,Z,0,6,0x61])
    k=novo([aj(1,500|2<<16)]);k.manda(pac(0,[112,1,255,255]));p1=k.le(60,[0,1,0,0,0,0])[1][2:6];k.manda(pac(60,[1,1,0x58,2,1,0]));k.manda(pac(0,[112,0,255,255]));ok('ajuste e por perfil',(p1,k.le(60,[0,1,0,0,0,0])[1][2:6]),([0,0,0,0],[244,1,2,0]))
    a,b=novo([aj(1,1)]),novo([]);ok('so a nossa pagina muda',[hex(0x8020000+i) for i in range(0,0x20000,256) if a.r(0x8020000+i,256)!=b.r(0x8020000+i,256)],['0x8039000'])
    def custo(b,prep):
        k=novo(prep,b);k.roda([(5,0x17,1)],20);i=(u32*6)();X.info(k.c,i);x=i[4];[k.volta() for _ in range(100)];X.info(k.c,i);q=(i[4]-x)//100;k.tecla(0x1c,1);X.info(k.c,i);x=i[4];k.volta();X.info(k.c,i);return q,i[4]-x
    print('instrucoes por volta (uma tecla segura, com tecla nova): original',custo(OF,[]),'com o patch',custo(PA,[]),'com tudo',custo(PA,TD))
    print('FALHAS',testar.falhas)
