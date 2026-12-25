"""Testes do patch no simulador: python3 testar.py patch.bin"""
import sys,random;from sim import *
PA=open(sys.argv[1],'rb').read();falhas=0
F1=(35,[1,0x39,0]+w(0xf001));cam=lambda k,l,c:(35,[1,k,l]+w(c))
def mt(k,seg,toq,tempo=200,duplo=0,espera=0,outra=0):
    return [(36,[1,k]+w(seg if seg<0x10000 else 0)+w(toq)+[tempo//10]),(60,[3,POS[k][0]*21+POS[k][1]]+w(tempo//10|(espera//10)<<8|outra<<15)+w(duplo))]
aj=lambda i,v:(60,[1,i]+list(struct.pack('<I',v)))
def novo(prep=(),b=None,flash=None):
    k=Tec(b or PA,flash)
    for p in prep:k.manda(pac(*p))
    k.roda([],560);k.log=[];k.t=1000;return k
def seq(log):
    o=[x[1] if len(x)==2 else x[1:] for x in txt(log)];return [x for i,x in enumerate(o) if not i or x!=o[i-1]] # o firmware repete alguns relatorios de mouse
def ok(nome,got,exp):
    global falhas;c=got==exp;falhas+=not c;print(('ok   ' if c else 'FALHA'),nome,'' if c else f'\n   veio {got}\n   quis {exp}')
A,B_,C_,Q,SH,CP,CT=4,5,6,0x14,0xe1,0x39,0xe0
def r(prep,ev,fim,**kw):return seq(novo(prep).roda(ev,fim,**kw))
E1=0x6226 # (
_r=PA[:4] and Tec(PA).le(60,[0,0x40,0,0,0,0])[1];V2=bool(_r) and len(_r)>2 and _r[2]>1
if __name__=='__main__':
    k=novo();print('versao',k.le(60,[0,0x40,0,0,0,0])[1])
    ok('indice errado e recusado',k.le(60,[0,0,0,0,0,0])[1][-1],0)
    ok('gravar e ler ajuste',[k.le(60,[1,1]+list(b'\x20\x03\x22\0'))[1],k.le(60,[0,1,0,0,0,0])[1]],[[1,1,0x20,3,0x22,0,0x4d],[0,1,0x20,3,0x22,0,0x4d]])
    # campos crus do MT chegam inteiros
    k=novo(mt(CP,0xf001,CP,120,0x6226,100,1));d=k.le(60,[2,63,0,0,0,0])[1];ok('campos do MT',d,[2,63,12,138,0x26,0x62,0x4d])
    # camadas
    D=[F1,cam(A,1,0x4c)]
    ok('Fn1+A, solta a Fn antes',r(D,[(5,CP,1),(20,A,1),(40,CP,0),(60,A,0)],80),['0x4c','-'])
    ok('A segura, encosta na Fn',r(D,[(5,A,1),(20,CP,1),(40,CP,0),(60,A,0)],80),['a','-'])
    ok('volume na Fn1, solta a Fn antes',r([F1,cam(A,1,0x10e9)],[(5,CP,1),(20,A,1),(40,CP,0),(60,A,0)],80),['consumo 0xe9','consumo 0x0'])
    ok('clique na Fn1, solta dentro da Fn',r([F1,cam(A,1,0x7301)],[(5,CP,1),(20,A,1),(40,A,0),(60,CP,0)],80),[('mouse',1,0,0,0),('mouse',0,0,0,0)])
    ok('segunda tecla Fn1',r(D+[cam(CT,0,0xf001)],[(5,CT,1),(20,A,1),(40,A,0),(60,CT,0)],80),['0x4c','-'])
    ok('Fn1+Fn2, vale a ultima; soltou, volta a primeira',r(D+[cam(Q,1,0xf002),cam(A,2,0x4b)],[(5,CP,1),(10,Q,1),(20,A,1),(30,A,0),(40,Q,0),(50,A,1),(60,A,0),(70,CP,0)],80),['0x4b','-','0x4c','-'])
    ok('tecla transparente usa a base',r(D+[cam(B_,1,1)],[(5,CP,1),(20,B_,1),(40,B_,0),(60,CP,0)],80),['b','-'])
    for l,f in((1,0xf001),(2,0xf002),(3,0xf003)):ok(f'Combine Ctrl+C na Fn{l}',r([cam(CP,0,f),cam(A,l,0x6106)],[(5,CP,1),(20,A,1),(40,CP,0),(60,A,0)],80),['Ctrl+c','-'])
    ok('Combine na Fn e tecla comum em seguida',r([F1,cam(A,1,0x6106)],[(5,CP,1),(20,A,1),(30,A,0),(35,CP,0),(40,A,1),(50,A,0)],80),['Ctrl+c','-','a','-'])
    ok('funcao da Fn1 numa tecla com MT',r(D+mt(A,SH,A),[(5,CP,1),(20,A,1),(300,A,0),(320,CP,0)],340),['0x4c','-'])
    if not V2:
        k=novo([F1,cam(A,1,0xf109)]);k.roda([(5,CP,1),(20,A,1),(3100,A,0),(3200,CP,0)],3300);ok('tecla de perfil na Fn1 (3 s, como de fabrica)',k.r(k.gp-0x6d8,1)[0],1)
        O=[cam(CP,0,0xf011),cam(A,1,0x4c)]
        ok('camada de uma vez: segurada vale como Fn',r(O,[(5,CP,1),(20,A,1),(40,A,0),(50,A,1),(60,A,0),(70,CP,0),(90,A,1),(99,A,0)],120),['0x4c','-','0x4c','-','a','-'])
        ok('camada de uma vez: o tempo acaba',r(O,[(5,CP,1),(20,CP,0),(900,A,1),(920,A,0)],940),['a','-'])
    O=[cam(CP,0,0xf011),cam(A,1,0x4c)]
    ok('camada de uma vez: so a proxima',r(O,[(5,CP,1),(20,CP,0),(100,A,1),(120,A,0),(140,A,1),(160,A,0)],180),['0x4c','-','a','-'])
    # tap/hold
    ok('MT comum igual ao de fabrica',[txt(novo(mt(SH,SH,E1),b).roda([(5,SH,1),(60,SH,0),(100,SH,1),(330,A,1),(350,A,0),(400,SH,0)],420)) for b in(PA,)],[txt(novo(mt(SH,SH,E1),OF).roda([(5,SH,1),(60,SH,0),(100,SH,1),(330,A,1),(350,A,0),(400,SH,0)],420))])
    M=mt(CP,0xf001,CP,120)+[cam(A,1,0x4c)]
    ok('Caps no toque',r(M,[(5,CP,1),(60,CP,0)],90),['0x39','-'])
    ok('Fn1 ao segurar',r(M,[(5,CP,1),(200,A,1),(220,A,0),(240,CP,0)],260),['0x4c','-'])
    ok('Fn1 ao segurar, solta a Fn antes',r(M,[(5,CP,1),(200,A,1),(220,CP,0),(240,A,0)],260),['0x4c','-'])
    ok('outra tecla conta como segurar (Fn)',r(mt(CP,0xf001,CP,120,outra=1)+[cam(A,1,0x4c)],[(5,CP,1),(30,A,1),(50,A,0),(60,CP,0)],90),['0x4c','-'])
    ok('outra tecla conta como segurar (Shift)',r(mt(SH,SH,E1,200,outra=1),[(5,SH,1),(30,A,1),(50,A,0),(60,SH,0)],90),['Shift+a','Shift','-'])
    DD=mt(SH,SH,E1,120,0x2f,100)
    ok('toque duplo',r(DD,[(5,SH,1),(40,SH,0),(80,SH,1),(110,SH,0)],140),['0x2f','-'])
    ok('toque simples com espera',txt(novo(DD).roda([(5,SH,1),(40,SH,0)],200)),[(141,'Shift+9'),(145,'-')])
    ok('toque e outra tecla logo depois, na ordem',r(DD,[(5,SH,1),(40,SH,0),(60,A,1),(90,A,0)],200),['Shift+9','-','a','-'])
    ok('dois toques lentos',r(DD,[(5,SH,1),(40,SH,0),(200,SH,1),(230,SH,0)],400),['Shift+9','-','Shift+9','-'])
    k=novo(mt(CP,0xf109,CP,120));k.roda([(5,CP,1),(200,CP,0)],230);ok('perfil ao segurar',(k.r(k.gp-0x6d8,1)[0],seq(k.log)),(1,[]))
    k=novo(mt(CP,CP,0xf10a,120));k.roda([(5,CP,1),(50,CP,0)],80);ok('perfil no toque',k.r(k.gp-0x6d8,1)[0],2)
    ok('diagonal clicando',len({(x[2],bool(x[3]),bool(x[4])) for x in txt(novo([aj(17,800|15<<16),cam(A,0,0x7305),cam(Q,0,0x7306),cam(C_,0,0x7301)]).roda([(5,A,1),(5,Q,1),(50,C_,1),(100,C_,0),(150,A,0),(150,Q,0)],200))}&{(1,True,True),(0,True,True)}),2)
    ok('volume ao segurar',r(mt(CP,0x10e9,CP,120,outra=1),[(5,CP,1),(200,CP,0)],230),['consumo 0xe9','consumo 0x0'])
    k=novo(mt(CP,0xf001,CP,120)+[cam(A,1,0x4c)]);k.w(0x20002e92,[6]);k.ocupado=lambda t:t%8!=0;ok('toque a 125 Hz nao se perde',seq(k.roda([(5,CP,1),(60,CP,0)],120)),['0x39','-'])
    # sticky
    S_=[aj(1,800|0x22<<16)]
    ok('sticky: Shift, A, A',r(S_,[(5,SH,1),(40,SH,0),(100,A,1),(130,A,0),(150,A,1),(170,A,0)],200),['Shift','Shift+a','a','-','a','-'])
    ok('sticky: segurar funciona como sempre',r(S_,[(5,SH,1),(40,A,1),(60,A,0),(80,SH,0),(100,A,1),(120,A,0)],150),['Shift','Shift+a','Shift','-','a','-'])
    ok('sticky: o tempo acaba',[x[1] for x in txt(novo(S_).roda([(5,SH,1),(40,SH,0),(900,A,1),(920,A,0)],940))],['Shift','-','a','-'])
    ok('sticky: Fn cancela',r(S_+D,[(5,SH,1),(40,SH,0),(60,CP,1),(80,A,1),(90,A,0),(99,CP,0)],120),['Shift','-','0x4c','-'])
    ok('sticky desligado',r([],[(5,SH,1),(40,SH,0),(100,A,1),(130,A,0)],150),['Shift','-','a','-'])
    ok('sticky com toque de MT',r(S_+mt(Q,CT,Q,200,outra=1),[(5,SH,1),(40,SH,0),(80,Q,1),(120,Q,0)],160),['Shift','Shift+q','-'])
    # mouse
    MO=[aj(17,800|15<<16),cam(A,0,0x7305),cam(Q,0,0x7306),cam(B_,0,0x7308),cam(C_,0,0x7301)]
    l=[x for x in txt(novo(MO).roda([(5,A,1),(1005,A,0)],1100)) if x[1]=='mouse'];ok('mouse: 800 por segundo',(abs(sum(x[3] for x in l)-800)<=8,all(x[4]==x[5]==0 for x in l),l[-1][0]<1012),(True,True,True))
    k=novo(MO);k.ocupado=lambda t:t%8!=0;l=[x for x in txt(k.roda([(5,A,1),(1005,A,0)],1100)) if x[1]=='mouse'];ok('mouse a 125 Hz',abs(sum(x[3] for x in l)-800)<=12,True)
    l=[x for x in txt(novo(MO).roda([(5,A,1),(5,Q,1),(1005,A,0),(1005,Q,0)],1100)) if x[1]=='mouse'];ok('mouse na diagonal',(abs(sum(x[3] for x in l)-800)<=8,abs(sum(x[4] for x in l)+800)<=8),(True,True))
    l=[x for x in txt(novo(MO).roda([(5,B_,1),(1005,B_,0)],1100)) if x[1]=='mouse'];ok('roda: 15 por segundo',abs(sum(x[5] for x in l))in(14,15,16),True)
    l=[x for x in txt(novo(MO).roda([(5,A,1),(100,C_,1),(200,C_,0),(300,A,0)],400)) if x[1]=='mouse'];b=[x[2] for x in l];ok('clique andando',(1 in b,b[-1],b[0]),(True,0,0))
    ev=[(5,A,1),(60,A,0),(80,Q,1),(100,C_,1),(120,C_,0),(140,Q,0)];ok('mouse sem ajuste: igual ao de fabrica',txt(novo(MO[1:]).roda(ev,200)),txt(novo(MO[1:],OF).roda(ev,200)))
    print('FALHAS',falhas);sys.exit(falhas>0)
