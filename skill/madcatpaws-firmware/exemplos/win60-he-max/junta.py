"""python3 junta.py novo.bin: a junta() do patch contra a rotina de fabrica 0x16fda: todos os 256 estados x resultado anterior x modo, com a tecla fora da leitura, colunas que nao existem e sorteios do teclado inteiro."""
import sys;N=sys.argv[1];sys.argv=['x',N]
from testar import *
import random,re
b=open(N,'rb').read();v=struct.unpack('<I',b[0x704+0x10000:0x708+0x10000])[0]
im=(v>>31&1)<<20|(v>>21&0x3ff)<<1|(v>>20&1)<<11|(v>>12&0xff)<<12
if im>>20:im-=1<<21
A=[(Tec(OF),0x16fda),(Tec(b),0x14704+im)];E,C,T,M=0x2000747e,0x20007400,0x20002eb0,0x2000441c+0x5e8
def compara(cru,est,modo,tem,b4,b2,b0):
    r=[]
    for t,f in A:
        g=t.gp;t.w(C,cru+est);t.w(M,modo);t.w(T,struct.pack('<6I',*tem));t.w(g-0x6b4,w(b4));t.w(g-0x6b2,[b2]);t.w(g-0x6b0,w(b0));t.w32(g-0x69c,t.r32(g-0x69c)&~4)
        t.chama(f,21,6,E,C,T,0x2000441c);r.append((t.a(0),t.r(C,252),t.r(M,126),t.r32(g-0x69c)&4,t.r(T,24)))
    return r[0]==r[1]
F=0;n=0;g=random.Random(1);cheio=[0x1fffff]*6
for i in range(0,256*12*2,126):
    cs=[(j%256,j//256%12,j//3072) for j in range(i,i+126)]
    cs=[(a,b,c&1) for a,b,c in cs];n+=1
    F+=not compara(bytes(a for a,_,_ in cs),bytes(b for _,b,_ in cs),bytes(c<<7|3 for _,_,c in cs),cheio,0,0,0)
for z in range(256*12*2): # uma tecla por vez: o valor devolvido depende so dela
    k=g.randrange(126);cr,es,mo=(bytearray(126) for _ in range(3));cr[k]=z%256;es[k]=z//256%12;mo[k]=(z//3072)<<7|g.randrange(16);n+=1
    F+=not compara(bytes(cr),bytes(es),bytes(mo),cheio,0,0,0)
for z in range(6000):
    q=g.choice((0,.02,.2,1));f=lambda m:bytes(g.randrange(m) if g.random()<q else 0 for _ in range(126));n+=1
    F+=not compara(f(256),f(12),bytes(g.choice((0,3,9,0x80,0x83,0x40)) if g.random()<q else 3 for _ in range(126)),[g.choice((0x1fffff,0x7fff,g.getrandbits(21))) for _ in range(6)],g.choice((0,0,1,2,256)),g.choice((g.randrange(6)<<5|g.randrange(21),g.randrange(256))),g.choice((0,0,1,16,15)))

v=struct.unpack('<I',b[0x10858:0x1085c])[0];im=(v>>31&1)<<20|(v>>21&0x3ff)<<1|(v>>20&1)<<11|(v>>12&0xff)<<12
if im>>20:im-=1<<21
for z in range(4000):
    q=g.choice((3,40,60000));mp=struct.pack('<504H',*[g.randrange(q) for _ in range(504)]);a=(g.randrange(6),g.choice((g.randrange(q),0,0xf001,struct.unpack_from('<H',mp,2*g.randrange(504))[0],g.randrange(1<<17))));r=[]
    for t,f in((A[0][0],0x16db0),(A[1][0],0x14858+im)):t.w(0x2000441c+0x1f8,mp);t.chama(f,0x2000441c,*a);r.append(t.a(0))
    F+=r[0]!=r[1];n+=1
print('comparacoes',n,'FALHAS',F)
