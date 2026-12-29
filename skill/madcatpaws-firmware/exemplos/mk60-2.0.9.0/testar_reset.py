"""python3 -B testar_reset.py oficial.bin v18.bin   Padrao de fabrica com camada, toggle, one-shot, sticky e teclas ativas, pelo comando e pela tecla. Qualquer FALHA = nao gravar. Com a v17 no lugar, tem de falhar."""
import sys,os
O,V=sys.argv[1:3]; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); sys.dont_write_bytecode=True; sys.path[:0]=[S+'/arm',S+'/mk60-2.0.9.0']
import struct,mapa; from simulador import *
E=mapa.E; E['cmds']['0201']=0x80174f4; H=lambda *x:struct.pack('<%dH'%len(x),*x); CAPS,LS,A,Q=(3,0),(4,0),(3,1),(2,1); ruim=0
mt=lambda tap,hold:H(tap,hold,200,0,200)+bytes([0,0xa5,0,0,0,0])
def salva(t):
    for _ in range(12): t.t+=700; t.call(E['tarefa_salva'])
def digita(t):
    t.saida=[]
    for k in sorted(t.idx): t.ap(k); t.ms(12); t.so(k); t.ms(12)
    t.ms(300); return [b for _,_,b in t.saida]
novo=lambda:Teclado(V,E,None,flash=b'\xff'*TAM_AREA)
REF=digita(Teclado(O,E,None,flash=b'\xff'*TAM_AREA))
def testa(nome,mapa_,adv,prepara,solta=(),tecla=None):
    global ruim; t=novo()
    for k,l,c in mapa_: t.poe(k,l,c); t.poe(k,l+4,c)
    for k,d in adv: assert t.cmd(6,2,*k,3,*d)[4]!=0xff
    t.cmd(5,6,32,3,2,0,45,0); t.or_(E['SALVAR'],0x7f); salva(t); prepara(t)
    if tecla: t.ap(tecla); t.ms(3600); t.so(tecla); r=None
    else: r=t.cmd(2,1,0,0)[:4]
    t.ms(60); t.so(*solta); t.ms(60); salva(t); t.ms(60); cam=t.m(E['CAMADAS']+1,5); certo=cam==bytes(5) and struct.unpack('<H',t.m(t.M(CAPS),2))[0]==0x39 and r in(None,[2,1,0,0]) and digita(t)==REF
    ruim+=not certo; print('ok   ' if certo else 'FALHA',nome,'' if certo else f'camadas {cam.hex()}',flush=True)
seg=lambda *k:lambda t:(t.ap(*k),t.ms(400))
toca=lambda k,ms=500:lambda t:(t.toca(k),t.ms(ms))
testa('nada ativo',[],[],lambda t:None)
for n in(1,2,3):
    F=0xf100+n
    testa(f'Fn{n} no Caps, segurada, pelo app',[(CAPS,0,F)],[],seg(CAPS),(CAPS,)); testa(f'Fn{n} no Caps, reset em Fn{n} + Q',[(CAPS,0,F),(Q,n,0xf200)],[],seg(CAPS),(CAPS,),Q)
    testa(f'Fn{n} em tap/hold no Caps, reset em Fn{n} + Q',[(Q,n,0xf200)],[(CAPS,mt(0x39,F))],seg(CAPS),(CAPS,),Q); testa(f'Fn{n} toggle, reset em Fn{n} + Q',[(Q,n,0xf200)],[(CAPS,mt(0xf120+n,0))],toca(CAPS),(),Q)
testa('Fn1 one-shot armada',[],[(CAPS,mt(0xf111,0))],toca(CAPS,100)); testa('sticky Shift armado',[],[],toca(LS,100)); testa('Fn de fabrica + R',[],[],seg((5,11)),((5,11),),(2,4)); testa('tecla comum segurada',[],[],seg(A),(A,))
print('FALHAS' if ruim else 'RESULTADO TUDO CERTO',ruim or ''); sys.exit(bool(ruim))
