"""Novidades da v2: python3 novos.py v2.bin"""
import sys
from testar import *
import testar
pf=lambda k:k.r(k.gp-0x6d8,1)[0]
T=lambda c,t,d=20:[(t,c,1),(t+d,c,0)]
def u(*l):return [x for y in l for x in y]
if __name__=='__main__':
    ok('versao e funcoes',novo().le(60,[0,0x40,0,0,0,0])[1],[0,0x40,14,0xff,0xff,0,0x4d])
    for n in(1,63):ok(f'palavra {n} do perfil',[novo().le(60,[1,0x80+n,9,8,7,6])[1],],[[1,0x80+n,9,8,7,6,0x4d]])
    ok('indices errados',[novo().le(60,[1,i,1,1,1,1])[1][-1] for i in(0,16,0x20,0x3f,0x42,0x7f,0x80,0xc0,0xff)],[0]*9)
    # perfil na hora
    for l,p in((0,[]),(1,[F1])):
        k=novo(p+[cam(A,l,0xf109)]);ev=([(5,CP,1)] if l else [])+T(A,20,30);lg=k.roda(ev,40);ok(f'perfil 2 na hora, camada {l}',(pf(k),k.t-1000),(1,39))
    for i,c in enumerate((0xf108,0xf109,0xf10a,0xf10c)):
        k=novo([cam(A,0,c)]);k.roda(T(A,5),40);ok(f'perfil {i+1}',(pf(k),seq(k.log)),(i,[]))
    k=novo([F1,cam(A,1,0xf109)]);l=seq(k.roda([(5,CP,1),(20,A,1),(300,B_,1),(320,B_,0),(400,A,0),(450,CP,0),(500,A,1),(520,A,0)],600));ok('trocou com a Fn segura: nada vaza do mapa novo',(l,pf(k)),(['b','-','a','-'],1))
    k=novo([F1,cam(A,1,0xf109)]);k.roda(T(A,5),9);k.roda([(20,CP,1),(30,A,1),(50,A,0),(60,CP,0),(100,CP,1),(110,A,1),(130,A,0),(140,CP,0)],200);ok('no perfil 2 (de fabrica) o Caps e Caps',pf(k),1)
    k=novo([(112 if 0 else 0,[112,1,255,255]),(35,[1,CP,0]+w(0xf001)),cam(A,1,0xf108),(0,[112,0,255,255]),F1,cam(A,1,0xf109)]);
    k.chama(0x1328a,1)
    # Mac fora
    k=novo([cam(A,0,5)]);s=[k.manda(pac(0,[o]+[255]*6)) for o in(33,34,48,49,33,34)];ok('hub: comandos Win/Mac respondem e nada muda',([list(x[4:7]) for x in s],k.chama(0x12d52),k.r(0x2000441c+0x1f8+2*64,2)),([[0,33,1],[0,34,0],[0,48,1],[0,49,1],[0,33,1],[0,34,0]],0,b'\5\0'))
    k=novo([cam(A,0,0xf102),cam(Q,0,0xf101)]);lg=k.roda([(5,A,1),(3500,A,0),(3600,Q,1),(7000,Q,0),(7100,B_,1),(7120,B_,0)],7200);ok('teclas Win e Mac nao fazem nada e o teclado segue',(seq(lg),k.chama(0x12d52)),(['b','-'],0))
    k=novo();k.w(0x20002e93,[1]);k.chama(0x122c6,k.chama(0x12d52)*4);ok('quem estava em Mac abre no Win',(k.chama(0x12d52),k.r(0x2000441c+0x1f8+2*(5*21+1),4).hex()),(0,'e300e200'))
    # one-shot
    O=[cam(CP,0,0xf011),cam(A,1,0x4c),cam(B_,1,0x4d)]
    ok('one-shot: so a proxima',r(O,u(T(CP,5),T(A,100),T(A,140)),180),['0x4c','-','a','-'])
    ok('one-shot segurado: tambem so a proxima',r(O,[(5,CP,1)]+u(T(A,50),T(A,90))+[(150,CP,0)],180),['0x4c','-','a','-'])
    ok('one-shot de novo cancela',r(O,u(T(CP,5),T(CP,60),T(A,120)),160),['a','-'])
    ok('one-shot: 3 s sem tecla',r(O,u(T(CP,5),T(A,3100)),3150),['a','-'])
    ok('one-shot: 2,9 s ainda vale',r(O,u(T(CP,5),T(A,2900)),2950),['0x4c','-'])
    ok('one-shot: Shift nao gasta',r(O,u(T(CP,5),[(50,SH,1)],T(A,80),[(120,SH,0)],T(A,150)),200),['Shift','Shift+0x4c','Shift','-','a','-'])
    ok('one-shot: a tecla segura fica na camada dela',r(O,u(T(CP,5),[(50,A,1)],T(B_,80),[(120,A,0)]),160),['0x4c','0x4c+b' ,'0x4c','-'])
    # toggle
    G=[cam(CP,0,0xf021),cam(A,1,0x4c),cam(CP,1,0x1d)]
    ok('toggle: liga, fica, desliga',r(G,u(T(CP,5),T(A,50),T(A,90),T(CP,150),T(A,200)),240),['0x4c','-','0x4c','-','a','-'])
    ok('toggle segurado: nao muda',r(G,[(5,CP,1)]+T(A,50)+[(500,CP,0)]+T(A,550),600),['0x4c','-','0x4c','-'])
    ok('toggle: 10 s depois ainda vale',r(G,u(T(CP,5),T(A,10000)),10050),['0x4c','-'])
    ok('toggle: a tecla de volta ignora a funcao que tiver na camada',r(G,u(T(CP,5),T(CP,50),T(A,100)),140),['a','-'])
    k=novo(G+[cam(Q,1,0xf109)]);l=k.roda(u(T(CP,5),T(Q,50),T(A,200)),300);ok('toggle: trocar de perfil destrava',(pf(k),seq(l)),(1,['a','-']))
    ok('toggle na Fn1 e momentary na Fn2',r(G+[cam(CT,1,0xf002),cam(A,2,0x4b)],u(T(CP,5),[(50,CT,1)],T(A,80),[(120,CT,0)],T(A,150),T(CP,200),T(A,250)),300),['0x4b','-','0x4c','-','a','-'])
    ok('toggle Fn1, one-shot Fn2, volta para a Fn1',r(G+[cam(CT,1,0xf012),cam(A,2,0x4b)],u(T(CP,5),T(CT,50),T(A,100),T(A,150)),200),['0x4b','-','0x4c','-'])
    for n in(1,2,3):ok(f'toggle e one-shot Fn{n}',[r([cam(CP,0,b+n),cam(A,n,0x4c)],u(T(CP,5),T(A,50),T(A,100)),150) for b in(0xf020,0xf010)],[['0x4c','-','0x4c','-'],['0x4c','-','a','-']])
    # dentro do MT: toque = one-shot ou toggle, segurar = outra Fn ou tecla
    M=[cam(A,1,0x4c),cam(A,2,0x4b)]
    ok('MT: toque one-shot Fn1',r(mt(CP,0xf002,0xf011,120)+M,u(T(CP,5),T(A,100),T(A,150)),200),['0x4c','-','a','-'])
    ok('MT: segurar Fn2',r(mt(CP,0xf002,0xf011,120)+M,[(5,CP,1)]+T(A,200)+[(250,CP,0)]+T(A,300),350),['0x4b','-','a','-'])
    ok('MT: toque toggle, a mesma tecla primeiro desliga',r(mt(CP,0xf002,0xf021,120)+M,u(T(CP,5),T(A,100),T(A,150),[(200,CP,1)],T(A,400),[(450,CP,0)],T(A,500)),550),['0x4c','-','0x4c','-','a','-','a','-'])
    ok('MT: toque toggle, segurar Shift',r(mt(CP,SH,0xf021,120,outra=1)+M,u([(5,CP,1)],T(A,50),[(100,CP,0)]),150),['Shift+a','Shift','-'])
    ok('sticky e one-shot juntos',r([aj(1,800|0x22<<16)]+O,u(T(CP,5),T(SH,50),T(A,100),T(A,150)),200),['Shift','Shift+0x4c','0x4c','-','a','-'])
    # mudanca feita ha menos de 0,5 s: a troca espera o laco salvar, senao ela se perdia
    pos=lambda l,t:0x2000441c+0x1f8+0xfc*l+2*(POS[t][0]*21+POS[t][1])
    k=novo([F1,cam(4,1,0xf109)]);k.w(pos(1,0x16),bytes(w(0x52)));k.w32(k.gp-0x69c,k.r32(k.gp-0x69c)|0x20000);k.roda([(5,CP,1),(20,4,1),(60,4,0),(80,CP,0)],300);a=pf(k);k.roda([],700,ini=300);b=pf(k);k.manda(pac(0,[112,0,255,255]));k.roda([],40)
    ok('mudanca ainda nao salva sobrevive a troca de perfil',(a,b,k.r(pos(1,0x16),1)[0]),(0,1,0x52))
    print('FALHAS',testar.falhas)
